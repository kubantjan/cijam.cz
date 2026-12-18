#!/usr/bin/env bash
# Ohlásí vyhledávačům (Bing, Seznam, Yandex, Naver přes IndexNow), že se web změnil.
# Klíč je veřejný soubor <klíč>.txt v kořeni webu. Nový klíč = nový soubor + změnit KEY níže.
set -euo pipefail
SITE="https://cijam.cz"
KEY="57bd521cf4cd01ea42c90d44f63e5627"

# Počkat, až GitHub Pages nasadí aktuální verzi (klíč musí být na webu dostupný).
for i in $(seq 1 20); do
  if curl -fsS "$SITE/$KEY.txt" | grep -q "$KEY"; then break; fi
  echo "Čekám na nasazení webu ($i/20)…"; sleep 30
done
sleep 60  # Pages nasazuje chvíli i po zveřejnění klíče

URLS=$(curl -fsS "$SITE/sitemap.xml" | grep -o '<loc>[^<]*</loc>' | sed 's/<[^>]*>//g' \
  | python3 -c 'import json,sys; print(json.dumps([l.strip() for l in sys.stdin if l.strip()]))')
echo "Ohlašuji: $URLS"

curl -fsS -X POST "https://api.indexnow.org/indexnow" \
  -H "Content-Type: application/json; charset=utf-8" \
  -d "{\"host\":\"cijam.cz\",\"key\":\"$KEY\",\"keyLocation\":\"$SITE/$KEY.txt\",\"urlList\":$URLS}" \
  -w "IndexNow odpověď: %{http_code}\n" -o /dev/null
