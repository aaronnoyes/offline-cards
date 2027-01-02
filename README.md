# Offline card browser

Search every Magic card with Scryfall-style syntax, without a connection. Text only for now.

    python3 build.py            # downloads Scryfall's Oracle Cards, needs Python 3.9+ and nothing else
    python3 -m http.server -d dist/site 8000

- `dist/cards.html`: the whole app and its data in one file. Open it directly.
- `dist/site/`: the installable version. Host it on any static HTTPS host; after the first visit it works offline.

On every push to `main`, and every Monday, `.github/workflows/pages.yml` rebuilds with the latest cards, runs the tests and publishes `dist/site/` to GitHub Pages (Settings > Pages > Source: GitHub Actions).

Lists are saved in the browser (localStorage), so they belong to one browser on one device. Lists can be exported to and imported from text files, one list or all of them at once; ordinary decklist files work too.

In a list, cards are grouped by type until you put them in sections of your own (Commander, Ramp, anything). A section can have a target count and can be left out of the deck's numbers. In list text a section is a `## Name` line, with optional notes: `## Lands [37]`, `## Maybeboard [not counted]`.

The themes page comes from `themes.json`: each theme is a few roles, each role a search. Where they came from: [docs/theme-notes.md](docs/theme-notes.md).

Rerun `build.py` for new sets. Tests: `node --test test/` after a build.

Oracle Cards has one printing per card, so set, rarity and date filters only see that printing.

## Attribution

Offline card browser is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC. See the [Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy).

Card data comes from [Scryfall](https://scryfall.com), and card tags from its [Tagger](https://tagger.scryfall.com) project. This project is not made, endorsed or supported by Scryfall. Keep it free to use: both policies rule out charging for access.
