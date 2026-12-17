# cijam.cz

Web úterního jamu kontaktní improvizace v Praze. Čistě statický web (HTML, CSS, JS), hostovaný na GitHub Pages.

## Program se bere z Google Kalendáře

Program na jednotlivá úterý se každou hodinu automaticky stáhne z kalendáře **Úterní CI Jams** (GitHub Action `.github/workflows/sync-calendar.yml`) a zapíše do `program.json`. Ručně ho jde spustit v záložce **Actions → Synchronizace programu z kalendáře → Run workflow**.

### Jak psát události v kalendáři

- **Název** události: `Jam <kdo hostuje>`, např. `Jam Anna a Honza`. Na webu se ukáže „Hostuje Anna a Honza“. Samotné `Jam` = hosté zatím nejsou.
- **Popis** události, každá věc na vlastním řádku:
  - `Hudba: Dan` → živá hudba, „Hraje Dan“
  - `Hudba: silent` → silent jam
  - `Hudba: playlist Anna` → playlist, „Pouští Anna“
  - `Hostuje: Adam` → přepíše hosty z názvu
  - jakýkoli jiný řádek → veřejná poznámka (např. „Začínáme výjimečně v 19:00“)
  - řádek začínající `//` → interní, na web se nedostane
- **Zrušený jam**: dej do názvu „zrušeno“ (např. `Jam zrušeno`). Smazaná událost se na webu ukáže jako „Upřesníme“.
- **Soukromá událost** (Viditelnost: Soukromé) se na web nedostane vůbec.

### Jednorázové nastavení napojení

1. Google Kalendář → Nastavení kalendáře **Úterní CI Jams** → *Integrace kalendáře* → zkopíruj **Tajnou adresu ve formátu iCal**. Kalendář tím nemusí být veřejný.
2. GitHub repozitář → **Settings → Secrets and variables → Actions → New repository secret**, název `GOOGLE_CALENDAR`, hodnota = ta adresa.
3. **Settings → Actions → General → Workflow permissions**: „Read and write permissions“.
4. V **Actions** spusť workflow ručně a zkontroluj, že `program.json` je správně.

Pozor: synchronizace pokaždé přepíše celou sekci `program` v `program.json`. Ruční úpravy programu proto dělej v kalendáři, ne v souboru.

## Základní info

V `program.json` pod `info` jsou údaje, které se nemění každý týden: `start` a `end` (sezóna), `time`, `place`, `price`, `hosts`, `contact` (e-mail se zobrazí jako odkaz) a časy průběhu večera `t1`–`t4`. Upravíš je přímo na GitHubu (tužka → Commit changes). Prázdné pole se na webu nezobrazí. Anglická verze (`/en/`) bere stejné údaje, ale co je v `info_en`, má přednost (cena, kdo vede, časy). Poznámky z kalendáře se nepřekládají.

Formát jednoho dne v `program` (kdyby bylo potřeba bez kalendáře):

```json
"2027-01-12": { "mode": "hudebnik", "who": "Dan", "host": "Janka", "note": "" }
```

`mode`: `silent`, `hudebnik`, `playlist`, `zruseno`, nebo prázdné („Upřesníme“).

## Soubory

- `index.html` – hlavní stránka (česky), `en/index.html` – anglická verze (texty o průběhu večera, „Jdeš poprvé?“, zkrácené guidelines)
- `guidelines.html`, `guidelines.pdf` – celé guidelines Available Collective
- `program.json` – program a základní info
- `app.js`, `style.css` – vykreslení a vzhled
- `scripts/sync_calendar.py` – převod kalendáře na `program.json`
- `CNAME` – doména cijam.cz pro GitHub Pages

## Hosting a doména

1. V repozitáři: **Settings → Pages → Build and deployment → Deploy from a branch**, větev `main`, složka `/ (root)`.
2. U registrátora domény cijam.cz nastav DNS:
   - `A` záznamy pro `cijam.cz`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `AAAA` (volitelné): `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - `CNAME` pro `www`: `kubantjan.github.io`
3. V **Settings → Pages** zadej Custom domain `cijam.cz` a po ověření zapni **Enforce HTTPS**.

## Lokální náhled

```sh
python3 -m http.server 8000
```

a otevři http://localhost:8000 (přímé otevření souboru z disku program nenačte).
