"""Testy převodu kalendáře na program. Spuštění: python -m unittest discover tests"""
import datetime as dt
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import sync_calendar as sc  # noqa: E402

ICS = (Path(__file__).parent / "fixtures" / "sample.ics").read_bytes()


class BuildFeed(unittest.TestCase):
    def test_feed_skips_cancelled_and_uses_prague_time(self):
        site = {"updated": "2027-01-01T10:00:00+01:00",
                "info": {"time": "18:30–20:30", "place": "Wenzigova 20"},
                "program": {"2027-01-05": {"mode": "hudebnik", "who": "Dan", "host": "Anna", "note": ""},
                            "2027-01-12": {"mode": "zruseno", "who": "", "host": "", "note": ""},
                            "2027-06-29": {"mode": "", "who": "", "host": "", "note": ""}}}
        out = sc.build_feed(site).decode()
        self.assertEqual(out.count("BEGIN:VEVENT"), 2)
        self.assertIn("DTSTART:20270105T173000Z", out)   # zima: UTC+1
        self.assertIn("DTSTART:20270629T163000Z", out)   # léto: UTC+2
        self.assertIn("Živá hudba: Dan", out)
        self.assertNotIn("2027-01-12@", out)


class BuildProgram(unittest.TestCase):
    def setUp(self):
        self.p = sc.build_program(ICS, dt.date(2027, 1, 5), dt.date(2027, 6, 29))

    def test_live_music_host_and_note(self):
        self.assertEqual(self.p["2027-01-05"], {
            "mode": "hudebnik", "who": "Dan", "host": "Anna a Honza",
            "note": "Začínáme výjimečně v 19:00"})  # řádek // je interní

    def test_silent_in_title(self):
        self.assertEqual(self.p["2027-01-12"]["mode"], "silent")
        self.assertEqual(self.p["2027-01-12"]["host"], "Janka")

    def test_playlist_and_explicit_host(self):
        self.assertEqual(self.p["2027-01-19"], {"mode": "playlist", "who": "Adam", "host": "Adam", "note": ""})

    def test_cancelled(self):
        self.assertEqual(self.p["2027-01-26"]["mode"], "zruseno")

    def test_private_event_skipped(self):
        self.assertNotIn("2027-02-02", self.p)

    def test_plain_recurring_jam(self):
        self.assertEqual(self.p["2027-02-09"], {"mode": "", "who": "", "host": "", "note": ""})

    def test_season_bounds(self):
        self.assertNotIn("2026-12-29", self.p)  # vánoční jam před startem sezóny
        self.assertEqual(max(self.p), "2027-06-29")


class Season(unittest.TestCase):
    def test_starts_today_inside_season(self):
        info = {"start": "2027-01-05", "end": "2027-06-29"}
        self.assertEqual(sc.season(info, dt.date(2027, 3, 1)), (dt.date(2027, 3, 1), dt.date(2027, 6, 29)))


if __name__ == "__main__":
    unittest.main()
