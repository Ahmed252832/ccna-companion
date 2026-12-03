"""Build the local self-grade question bank from the user's shared Anki decks.

Input is the extracted JSON produced from the public Google Drive folder.
No media is packaged. Run from the project root:
  python tools/build_flashcards.py ../tmp/android-build/flashcards_extracted.json
"""
import json
import hashlib
import pathlib
import re
import sys

project = pathlib.Path(__file__).resolve().parent.parent
source = pathlib.Path(sys.argv[1])
decks = json.loads(source.read_text(encoding="utf-8"))

def topic_ids(title):
    day = int(re.search(r"Day\s+(\d+)", title, re.I).group(1))
    lower = title.lower()
    if day == 11:
        return [10] if "part 1" in lower else [11]
    if day == 13:
        return [13, 14, 15]
    if day == 21:
        return [21]
    if day == 54:
        part = int(re.search(r"part\s+(\d+)", lower).group(1))
        return [53 + part]
    if day in {59, 61, 63}:
        return [{59: 61, 61: 63, 63: 65}[day]]
    if 55 <= day <= 58:
        return [day + 2]
    if day == 60:
        return [62]
    if day == 62:
        return [64]
    return [day - 1] if 1 <= day <= 10 else [day]

deck_meta = [{"title": d["title"], "id": d["id"]} for d in decks]
rows = []
seen = set()
def add_card(topic, deck_index, card):
    deck = decks[deck_index]
    key = f"{topic}\0{deck['id']}\0{card['q']}\0{card['a']}"
    card_id = "flash-" + hashlib.sha1(key.encode("utf-8")).hexdigest()[:16]
    if card_id not in seen:
        rows.append([topic, deck_index, card["q"], card["a"], card_id])
        seen.add(card_id)
for deck_index, deck in enumerate(decks):
    topics = topic_ids(deck["title"])
    for topic in topics:
        for card in deck["cards"]:
            add_card(topic, deck_index, card)

# The playlist has no standalone Anki deck for these two resource cards.
# Use related cards from the linked decks and label their exact source.
def related(source_days, max_per_deck, target, words=None):
    for deck_index, deck in enumerate(decks):
        day = int(re.search(r"Day\s+(\d+)", deck["title"], re.I).group(1))
        if day not in source_days:
            continue
        cards = deck["cards"]
        if words:
            cards = [c for c in cards if any(w in (c["q"] + " " + c["a"]).lower() for w in words)]
        for card in cards[:max_per_deck]:
            add_card(target, deck_index, card)

related({5, 6, 11, 30}, 5, 12, ["frame", "packet", "mac", "route", "arp", "tcp"])
related({1, 13, 17, 23, 26, 31, 35, 39, 44, 48, 55, 59, 63}, 2, 66)

counts = {i: 0 for i in range(67)}
for topic, _, _, _, _ in rows:
    counts[topic] += 1
assert all(counts.values()), [k for k,v in counts.items() if not v]
assert len({d["id"] for d in decks}) == len(decks)

output = project / "app" / "src" / "main" / "assets" / "flashcards.js"
output.write_text(
    "// Generated from the user-provided Jeremy's IT Lab public Anki flashcard folder.\n"
    "// Text-only cards; images and audio are omitted. The source questions are English.\n"
    "const FLASH_DECKS=" + json.dumps(deck_meta, ensure_ascii=False, separators=(",", ":")) + ";\n"
    "const FLASH_ROWS=" + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";\n"
    "const FLASHCARDS=FLASH_ROWS.map(([topic,deck,q,a,id])=>({id,topic:'base-'+topic,deck,q,a,type:'flash'}));\n",
    encoding="utf-8",
)
print(json.dumps({"decks": len(decks), "cards": len(rows), "topics": sum(bool(v) for v in counts.values()), "bytes": output.stat().st_size, "min_per_topic": min(counts.values()), "max_per_topic": max(counts.values())}, indent=2))
