#!/usr/bin/env python3
"""Stáhne kalendář jamů (iCal) a přepíše sekci "program" v program.json.

Použití:
    CAL_ICS_URL=https://calendar.google.com/calendar/ical/.../basic.ics python scripts/sync_calendar.py
    python scripts/sync_calendar.py --file kalendar.ics

Jak psát události v kalendáři (viz README):
    Název:  "Jam Anna a Honza"      -> hostuje Anna a Honza
    Popis:  Hudba: Dan              -> živá hudba, hraje Dan
            Hudba: silent           -> silent jam
            Hudba: playlist Anna    -> playlist, pouští Anna
            Hostuje: Adam           -> přepíše hosty z názvu
            Začínáme v 19:00        -> jakýkoli další řádek je veřejná poznámka
            // interní věc          -> řádky začínající // se na web nedostanou
    Zrušený jam: v názvu "zrušeno" (nebo zrušená událost).
    Soukromá událost (Viditelnost: soukromé) se na web nedostane.
"""
import argparse
import datetime as dt
import html
import json
import os
import re
import sys
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

import icalendar
import recurring_ical_events

TZ = ZoneInfo("Europe/Prague")
ROOT = Path(__file__).resolve().parent.parent
PROGRAM = ROOT / "program.json"


def clean_text(raw):
    """Google posílá popis někdy jako HTML. Udělá z něj řádky čistého textu."""
    t = str(raw or "")
    t = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</li>", "\n", t)
    t = re.sub(r"<[^>]+>", "", t)
    t = html.unescape(t).replace("\xa0", " ")
    return [ln.strip() for ln in t.splitlines() if ln.strip()]


def strip_label(line, labels):
    m = re.match(r"(?i)^\s*(" + "|".join(labels) + r")\s*[:\-–]?\s*(.*)$", line)
    return m.group(2).strip() if m else None


def parse_music(value):
    v = value.strip()
    low = v.lower()
    if re.search(r"silent|ticho|bez hudby", low):
        return "silent", ""
    if "playlist" in low:
        return "playlist", re.sub(r"(?i)playlist\s*[:\-–(]?\s*", "", v).strip(" ()")
    who = re.sub(r"(?i)^(živá hudba|živě|live|hraje)\s*[:\-–]?\s*", "", v).strip()
    return "hudebnik", who


def parse_event(ev):
    title = str(ev.get("SUMMARY", "")).strip()
    lines = clean_text(ev.get("DESCRIPTION", ""))
    status = str(ev.get("STATUS", "")).upper()

    entry = {"mode": "", "who": "", "host": "", "note": ""}
    notes = []

    host = re.sub(r"(?i)^\s*(ci\s*)?jam\b\s*[:\-–]?\s*", "", title).strip()
    if re.search(r"(?i)zrušen|zrusen|nekoná|nekona", title) or status == "CANCELLED":
        entry["mode"] = "zruseno"
        host = ""
    elif re.search(r"(?i)\bsilent\b", host):
        entry["mode"] = "silent"
        host = re.sub(r"(?i)\s*[\-–,]?\s*\bsilent\b\s*", " ", host).strip()
    elif re.search(r"(?i)\bplaylist\b", host):
        entry["mode"] = "playlist"
        host = re.sub(r"(?i)\s*[\-–,]?\s*\bplaylist\b\s*", " ", host).strip()

    for ln in lines:
        if ln.startswith("//"):
            continue
        v = strip_label(ln, ["hudba", "music", "muzika"])
        if v is not None:
            if entry["mode"] != "zruseno" and v:
                entry["mode"], entry["who"] = parse_music(v)
            continue
        v = strip_label(ln, ["hostuje", "hostují", "host", "hosté", "vede", "vedou"])
        if v is not None:
            if v:
                host = v
            continue
        v = strip_label(ln, ["poznámka", "pozn\\.", "info"])
        notes.append(v if v is not None else ln)

    entry["host"] = host
    entry["note"] = " ".join(n for n in notes if n)
    return entry


def is_private(ev):
    return str(ev.get("CLASS", "PUBLIC")).upper() in ("PRIVATE", "CONFIDENTIAL")


def fetch_calendar(url):
    req = urllib.request.Request(url, headers={"User-Agent": "cijam-sync"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def season(info, today):
    """Rozsah dní, které synchronizujeme: od dneška (nejdřív od startu sezóny) do konce sezóny."""
    start = max(today, dt.date.fromisoformat(info["start"])) if info.get("start") else today
    end = dt.date.fromisoformat(info["end"]) if info.get("end") else today + dt.timedelta(days=200)
    return start, end


def build_program(ics_bytes, start, end):
    """Z obsahu .ics vrátí {"RRRR-MM-DD": {mode, who, host, note}} pro dny start..end."""
    cal = icalendar.Calendar.from_ical(ics_bytes)
    events = recurring_ical_events.of(cal).between(start, end + dt.timedelta(days=1))
    program = {}
    for ev in sorted(events, key=lambda e: str(e.get("DTSTART").dt)):
        if is_private(ev):
            continue
        d = ev.get("DTSTART").dt
        day = d.astimezone(TZ).date() if isinstance(d, dt.datetime) else d
        if day < start or day > end:
            continue
        key = day.isoformat()
        e = parse_event(ev)
        if key in program and program[key]["mode"] != "zruseno" and e["mode"] == "zruseno":
            continue  # jiná (nezrušená) událost téhož dne má přednost
        program[key] = e
    return dict(sorted(program.items()))


def dump_site(site):
    """JSON s jedním řádkem na každé úterý, aby se program.json dal snadno číst i upravovat ručně."""
    out = json.dumps(site, ensure_ascii=False, indent=2)
    out = re.sub(r"\{\s+(\"mode\": [^\n]*),\s+(\"who\": [^\n]*),\s+(\"host\": [^\n]*),\s+(\"note\": [^\n]*)\s+\}",
                 r"{ \1, \2, \3, \4 }", out)
    return out + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", help="lokální .ics místo CAL_ICS_URL")
    ap.add_argument("--today", help="RRRR-MM-DD, jen pro testy")
    args = ap.parse_args()

    if args.file:
        ics = Path(args.file).read_bytes()
    else:
        url = os.environ.get("CAL_ICS_URL", "").strip()
        if not url:
            sys.exit("Chybí CAL_ICS_URL (tajná adresa kalendáře ve formátu iCal).")
        ics = fetch_calendar(url)

    site = json.loads(PROGRAM.read_text(encoding="utf-8"))
    today = dt.date.fromisoformat(args.today) if args.today else dt.datetime.now(TZ).date()
    start, end = season(site.get("info", {}), today)
    program = build_program(ics, start, end)

    if site.get("program") != program:
        site["program"] = program
        site["updated"] = dt.datetime.now(TZ).isoformat(timespec="seconds")
    PROGRAM.write_text(dump_site(site), encoding="utf-8")
    print(f"program.json: {len(program)} termínů od {start} do {end}")


if __name__ == "__main__":
    main()
