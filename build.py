#!/usr/bin/env python3
"""Build the offline card browser.

    python3 build.py                     download today's Oracle Cards and build
    python3 build.py --from cards.jsonl.gz --tags tags.jsonl.gz   build from files you already have

Writes dist/site/ (installable web app) and dist/cards.html (everything in one file).
"""
import argparse, base64, datetime, gzip, hashlib, json, re, shutil, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
APP, DIST = ROOT / "app", ROOT / "dist"
API = "https://api.scryfall.com/bulk-data/"

DROP = {"art_series", "front_card"}  # art cards and pack inserts: nothing to play or search
EXTRA = {"token", "double_faced_token", "emblem", "planar", "scheme", "vanguard"}
SHAPE = {"mana_cost": "m", "type_line": "t", "oracle_text": "o", "power": "p",
         "toughness": "q", "loyalty": "y", "defense": "d"}
# Tagger tags about names, printings and design history. They're shown, but don't make cards similar.
# Everything below them in the hierarchy is trivia too, unless it also sits under a useful tag.
TRIVIA = set("""
card-names cycle unique-type-line type-errata cheaper-than-mv more-expensive-than-mv staple-with-set-s-mechanic
draft-signpost un-design dnd meme potentially-black-border unique-token fun-ruling deprecated-mechanics
deprecated-card-types digital-only-mechanics aesthetic-counter unique-mana-cost unnoted-tracked-information
noted-tracked-information front-card face-commander alt-commander paper-compatible token-versions-of-cards
vanity-card color-break uninspired multi-character-card unique-counter unprinted-token 40k-model
commander-set-booster-cards minigame keyword-errata named-token notorious-templating unique-keyword
unique-cr-reference planeswalker-deck-staples planeswalker-deck-face-card class-type-only mixed-subtypes
multiple-species-types four-plus-creature-types usg-storyline-in-cards tmp-storyline-in-cards
sth-storyline-in-cards wth-storyline-in-cards exo-storyline-in-cards token-errata transform-improvement
references-keyword rules-nightmare unstable-variant day-zero-errata unique-protection unique-type-exclusion
unique-p-t breaks-ktk-morph-rule unique-enchant-target helper-card cr-107-3f-x-card playtest-forecast
un-forecast old-banish-templating special-action scene digital-to-paper zoo that-s-how-the-game-works
predefined-token unique-noncreature-token token-without-a-card embalm-token eternalize-token phyrexian-token
guest-designer star-trek-episode-saga mechanical-foreshadow fulfilled-futureshift invitational-card
great-designer-search-3 tutored-by-name restores-old-rule no-creature-type no-planeswalker-type bablovian-faction-leader
power-nine you-make-the-card unique-token-type player-spotlight card-game-reference square-stats-matter
spell-with-no-casting-cost characteristic-defining-ability interrupt has-identical-token specialized
out-of-color-token one-off the-doctor
""".split())
# Labels that say little themselves but sit above useful tags (counterspell is under blue-effect).
LABELS = {"blue-effect", "black-effect", "red-effect", "green-effect", "white-effect"}
LEGAL = {"legal": "l", "banned": "b", "restricted": "r"}


def get(url):
    req = urllib.request.Request(url, headers={
        "User-Agent": "offline-card-browser/0.1", "Accept": "*/*"})
    return urllib.request.urlopen(req, timeout=300)


def face(src):
    out = {"n": src["name"]}
    for key, short in SHAPE.items():
        if src.get(key):
            out[short] = src[key]
    if "colors" in src:
        out["c"] = "".join(src["colors"])
    return out


def slim(c, formats):
    out = face(c)
    out.update(v=c.get("cmc", 0), i="".join(c["color_identity"]), s=c["set"],
               N=c["collector_number"], r=c["rarity"][0] if c["rarity"] in
               ("common", "uncommon", "rare", "mythic") else "s",
               a=c["released_at"], L=c["layout"],
               l="".join(LEGAL.get(c["legalities"].get(f), "n") for f in formats))
    if c.get("keywords"): out["k"] = c["keywords"]
    if c.get("produced_mana"): out["P"] = "".join(c["produced_mana"])
    if c.get("edhrec_rank"): out["e"] = c["edhrec_rank"]
    if c.get("reserved"): out["R"] = 1
    if c.get("game_changer"): out["g"] = 1
    if c.get("digital"): out["D"] = 1
    if c["set_type"] == "funny": out["u"] = 1
    # What Scryfall hides by default: non-cards, playtest cards, and the specialized
    # forms of Alchemy cards (which are legal nowhere because you can't put them in a deck).
    if (c["layout"] in EXTRA or c["set_type"] in ("memorabilia", "token", "minigame")
            or "playtest" in (c.get("promo_types") or [])
            or (c["set_type"] == "alchemy" and set(out["l"]) == {"n"})):
        out["x"] = 1
    if c.get("card_faces"):
        out["f"] = [face(f) for f in c["card_faces"]]
        out.pop("m", None)  # the faces carry the real costs
    return out


def pack_tags(rows, index):
    """index maps an oracle id to its card's position. See app/tags.js for the row format."""
    rows = sorted(rows, key=lambda t: t["slug"])
    place = {t["id"]: i for i, t in enumerate(rows)}
    by_id = {t["id"]: t for t in rows}
    missing = TRIVIA - {t["slug"] for t in rows}
    if missing:
        print("Note: trivia tags no longer on Tagger:", ", ".join(sorted(missing)))

    def trivia(t, path=()):
        if t["slug"] in TRIVIA or t["slug"].startswith("cycle-"): return True
        if t["slug"] in LABELS: return not path  # trivia itself, but not a reason to call its children trivia
        parents = [by_id[p] for p in t["parent_ids"] if p in by_id and p not in path]
        return bool(parents) and all(trivia(p, path + (t["id"],)) for p in parents)

    out = []
    for t in rows:
        at = sorted({index[x["oracle_id"]] for x in t["taggings"] if x["oracle_id"] in index})
        about = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", t["description"] or "").strip()
        out.append([t["slug"], int(trivia(t)), about, [place[p] for p in t["parent_ids"] if p in place],
                    [b - a for a, b in zip([0] + at, at)], t["aliases"]])
    return out


def rows_of(name, local):
    if local:
        raw = local.read_bytes()
    else:
        with get(API + name) as r:
            url = json.load(r)["jsonl_download_uri"]
        print("Downloading", url)
        with get(url) as r:
            raw = r.read()
    if raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    return [json.loads(line) for line in raw.splitlines() if line.strip()]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--from", dest="src", type=Path, help="local Oracle Cards .jsonl.gz")
    ap.add_argument("--tags", type=Path, help="local Oracle Tags .jsonl.gz")
    args = ap.parse_args()

    cards = rows_of("oracle-cards", args.src)
    cards = [c for c in cards if c["layout"] not in DROP]
    if len(cards) < 1000:
        raise SystemExit(f"Only {len(cards)} cards in the source; refusing to build.")

    cards.sort(key=lambda c: c["name"].lower())
    tags = pack_tags(rows_of("oracle-tags", args.tags), {c["oracle_id"]: i for i, c in enumerate(cards) if "oracle_id" in c})
    formats = list(cards[0]["legalities"])
    data = {"updated": datetime.date.today().isoformat(), "formats": formats,
            "sets": {c["set"]: c["set_name"] for c in cards},
            "cards": [slim(c, formats) for c in cards], "tags": tags,
            "themes": json.loads((ROOT / "themes.json").read_text())}
    known = {s for t in tags for s in [t[0], *t[5]]}
    for theme in data["themes"]:
        for group in theme["groups"]:
            for slug in re.findall(r"otag:([\w-]+)", group["query"]):
                if slug not in known:  # a renamed tag shouldn't stop the weekly update
                    print(f"Note: theme {theme['slug']} uses a tag that's no longer on Tagger: {slug}")
    packed = gzip.compress(json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode(), 9, mtime=0)

    shutil.rmtree(DIST, ignore_errors=True)
    site = DIST / "site"
    shutil.copytree(APP, site)
    (site / "cards.bin").write_bytes(packed)

    # The service worker's cache is named after the contents, so any change is an update.
    digest = hashlib.sha256()
    for f in sorted(site.iterdir()):
        digest.update(f.read_bytes())
    sw = site / "sw.js"
    sw.write_text(sw.read_text().replace("__VERSION__", digest.hexdigest()[:12]))

    html = (APP / "index.html").read_text()
    html = re.sub(r"<!--web-->.*?<!--/web-->", "", html, flags=re.S)
    html = html.replace('<link rel="stylesheet" href="style.css">',
                        "<style>" + (APP / "style.css").read_text() + "</style>")
    for name in ("search.js", "lists.js", "tags.js", "themes.js", "app.js"):
        tag = f'<script src="{name}"></script>'
        assert tag in html
        js = f"<script>{(APP / name).read_text()}</script>"
        if name == "search.js":
            js = f'<script type="text/plain" id="card-data">{base64.b64encode(packed).decode()}</script>' + js
        html = html.replace(tag, js)
    (DIST / "cards.html").write_text(html)
    print(f"{len(cards)} cards, {len(tags)} tags, {len(packed)/1e6:.1f} MB data, "
          f"{(DIST/'cards.html').stat().st_size/1e6:.1f} MB single file")


if __name__ == "__main__":
    main()
