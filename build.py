#!/usr/bin/env python3
"""Build the offline card browser.

    python3 build.py                     download today's Oracle Cards and build
    python3 build.py --from cards.jsonl.gz   build from a file you already have

Writes dist/site/ (installable web app) and dist/cards.html (everything in one file).
"""
import argparse, base64, datetime, gzip, hashlib, json, re, shutil, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
APP, DIST = ROOT / "app", ROOT / "dist"
API = "https://api.scryfall.com/bulk-data/oracle-cards"

DROP = {"art_series", "front_card"}  # art cards and pack inserts: nothing to play or search
EXTRA = {"token", "double_faced_token", "emblem", "planar", "scheme", "vanguard"}
SHAPE = {"mana_cost": "m", "type_line": "t", "oracle_text": "o", "power": "p",
         "toughness": "q", "loyalty": "y", "defense": "d"}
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


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--from", dest="src", type=Path, help="local Oracle Cards .jsonl.gz")
    args = ap.parse_args()

    if args.src:
        raw = args.src.read_bytes()
    else:
        with get(API) as r:
            url = json.load(r)["jsonl_download_uri"]
        print("Downloading", url)
        with get(url) as r:
            raw = r.read()
    if raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    cards = [json.loads(line) for line in raw.splitlines() if line.strip()]
    cards = [c for c in cards if c["layout"] not in DROP]
    if len(cards) < 1000:
        raise SystemExit(f"Only {len(cards)} cards in the source; refusing to build.")

    formats = list(cards[0]["legalities"])
    data = {"updated": datetime.date.today().isoformat(), "formats": formats,
            "sets": {c["set"]: c["set_name"] for c in cards},
            "cards": sorted((slim(c, formats) for c in cards), key=lambda c: c["n"].lower())}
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
    for name in ("search.js", "lists.js", "app.js"):
        tag = f'<script src="{name}"></script>'
        assert tag in html
        js = f"<script>{(APP / name).read_text()}</script>"
        if name == "search.js":
            js = f'<script type="text/plain" id="card-data">{base64.b64encode(packed).decode()}</script>' + js
        html = html.replace(tag, js)
    (DIST / "cards.html").write_text(html)
    print(f"{len(cards)} cards, {len(packed)/1e6:.1f} MB data, "
          f"{(DIST/'cards.html').stat().st_size/1e6:.1f} MB single file")


if __name__ == "__main__":
    main()
