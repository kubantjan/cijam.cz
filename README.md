# cijam.cz

Web úterního jamu kontaktní improvizace v Praze. Statický web postavený na Jekyllu, hostovaný na GitHub Pages (Pages ho sestaví samo po každém pushi do `main`). Program na jednotlivá úterý se bere z Google Kalendáře.

## Kde co upravit

| Chci změnit… | Soubor |
|---|---|
| program (hudba, kdo hostuje, poznámka, zrušení) | **Google Kalendář „Úterní CI Jams“**, ne soubor (viz níže) |
| místo, čas, cenu, kdo vede, kontakt, začátek a konec sezóny, časy průběhu večera | `_data/program.json` → `info` (anglické varianty v `info_en`) |
| měření návštěvnosti (GoatCounter) | `_config.yml` → `goatcounter` (statistiky na https://cijam.goatcounter.com) |
| texty stránky (nadpisy, „O jamu“, průběh večera, „Jdeš poprvé?“, menu) v CZ i EN | `_data/texts.yml` |
| pořadatele a jejich odkazy | `_config.yml` → `organizers` |
| guidelines (doslovný text z PDF) | `_includes/guidelines/cs.md`, `_includes/guidelines/en.md` |
| texty, které skládá JavaScript (stav „Koná se“, odpočet, popisky hudby) | `app.js` → objekt `T` |
| pravidla dělení peněz (skrytá kalkulačka `/kalkulacka/`) | `_data/finance.yml` |
| vzhled | `style.css` |
| fotka v záhlaví | `img/jam.jpg` + `img/jam.webp` (1200×628) |

Jednoduché úpravy jdou přímo na GitHubu: otevři soubor, tužka (Edit), **Commit changes**. Web se aktualizuje během minuty.

## Struktura

```
_config.yml               nastavení Jekyllu, pořadatelé
_data/texts.yml           všechny statické texty (cs, en)
_data/languages.yml       pořadí jazyků v přepínači
_layouts/default.html     <head>, horní lišta
_layouts/home.html        úvodní stránka (jedna šablona pro CZ i EN)
_layouts/guidelines.html  stránka s guidelines
_includes/                horní lišta, pořadatelé, guidelines
index.html, en/index.html, guidelines.html, en/guidelines.html
                          jen hlavičky (jazyk, šablona), obsah je v šablonách
app.js                    načte program.json, vykreslí příští jam a další úterky
_data/program.json        info o jamu + program (program přepisuje synchronizace); /program.json ho jen vydává pro app.js
robots.txt, sitemap.xml   pro vyhledávače (kalkulačka v sitemapě není a má noindex)
57bd…5627.txt             klíč IndexNow; scripts/indexnow.sh po změně ohlásí web Bingu a Seznamu
llms.txt, llms-full.txt   souhrn webu a programu pro AI asistenty (generuje Jekyll z dat)
jamy.ics                  veřejný kalendář k odběru, generuje ho synchronizace z _data/program.json
scripts/sync_calendar.py  převod kalendáře na _data/program.json
tests/                    testy synchronizace
```

Novou sekci úvodní stránky přidáš do `_layouts/home.html` a texty k ní do obou jazyků v `_data/texts.yml`.

## Program z Google Kalendáře

GitHub Action `.github/workflows/sync-calendar.yml` každou hodinu stáhne kalendář (tajná iCal adresa v secretu `GOOGLE_CALENDAR`) a přepíše sekci `program` v `_data/program.json` a veřejný kalendář `jamy.ics` (odběr na webu pod seznamem úterků; zrušené jamy v něm nejsou). Když se něco změní, aktualizuje i `updated` (na webu „Program aktualizován …“). Ručně: **Actions → Synchronizace programu z kalendáře → Run workflow**.

### Jak psát události v kalendáři

- **Název:** `Jam <kdo hostuje>`, např. `Jam Anna a Honza` → „Hostuje Anna a Honza“. Samotné `Jam` = hosté zatím nejsou. Jména piš tak, jak mají být na webu.
- **Popis**, každá věc na vlastní řádek:
  - `Hudba: Dan` → živá hudba, „Hraje Dan“
  - `Hudba: silent` → silent jam
  - `Hudba: playlist Anna` → playlist, „Pouští Anna“
  - `Hostuje: Adam` → přepíše hosty z názvu
  - jakýkoli jiný řádek → veřejná poznámka
  - řádek začínající `//` → interní, na web se nedostane
- **Zrušení:** `zrušeno` v názvu (např. `Jam zrušeno`). Událost nemaž, smazané úterý se ukáže jako „Upřesníme“.
- **Soukromá událost** (Viditelnost: Soukromé) se na web nedostane.
- U opakované události upravuj jen „Tuto událost“.

Stav na webu: událost v kalendáři = **Koná se**, `zrušeno` = **Nekoná se**, žádná událost = **Upřesníme**.

Synchronizace přepisuje celou sekci `program`, ruční úpravy programu v souboru proto vydrží jen do další synchronizace.

## Kontroly

`.github/workflows/check.yml` při každém pushi spustí testy synchronizace, zkontroluje `_data/program.json` a zkusí web sestavit Jekyllem.

## Lokální náhled

```sh
gem install jekyll -v 3.10.0 && gem install kramdown-parser-gfm webrick
jekyll serve        # http://localhost:4000
```

Synchronizace a testy:

```sh
pip install -r scripts/requirements.txt
python -m unittest discover tests
CAL_ICS_URL='https://…/basic.ics' python scripts/sync_calendar.py
```

## Hosting a doména

GitHub Pages: **Settings → Pages → Deploy from a branch**, `main`, `/ (root)`, Custom domain `cijam.cz`, Enforce HTTPS. DNS u Gigaserveru: A záznamy `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (+ AAAA `2606:50c0:800X::153`), `www` CNAME `kubantjan.github.io`.
