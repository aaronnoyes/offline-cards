# Offline card browser

Search every Magic card with Scryfall-style syntax, without a connection. Text only for now.

    python3 build.py            # downloads Scryfall's Oracle Cards, needs Python 3.9+ and nothing else
    python3 -m http.server -d dist/site 8000

- `dist/cards.html`: the whole app and its data in one file. Open it directly.
- `dist/site/`: the installable version. Host it on any static HTTPS host; after the first visit it works offline.

Lists are saved in the browser (localStorage), so they belong to one browser on one device. Edit list shows a list as text for copying out or pasting in.

Rerun `build.py` for new sets. Tests: `node --test test/` after a build.

Oracle Cards has one printing per card, so set, rarity and date filters only see that printing.
