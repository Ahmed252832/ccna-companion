"""Build the offline topic-to-video index from Jeremy's public playlist metadata.

Run: python tools/build_videos.py path/to/yt-dlp-flat-playlist.json
The groups below follow TOPICS in topics.js. Positions are 1-based playlist entries.
Only videos about the topic are grouped together; no full-playlist URL is used for playback.
"""

import json
import re
import sys
from pathlib import Path


GROUPS = """
1
4,5
6,7
8,9
10
11,12
13
14,15
16,17
18
19
20,21,22
23,24
25
26
27,28
29,30
31,32
33,34
35,36
37,38
39,40,41,42,43,44
45,46
47,48
49,50
51,52
53,54
55,56
57,58
59,60
61,62
63,64
65,66
67,68
69,70
71,72
73,74
75,76
77,78
79,80
81,82
83,84
85,86
87,88
89,90
91,92
93,94
95,96
97,98
99,100
101,102
103,104
105,106
107,108
109,112
110
111
113
114
115
116,117
118
120
121,122
123
124
126
""".strip().splitlines()


def main():
    source = Path(sys.argv[1])
    entries = json.loads(source.read_text(encoding="utf-8-sig"))["entries"]
    topics_source = (Path(__file__).parents[1] / "app/src/main/assets/topics.js").read_text(encoding="utf-8")
    slugs = re.findall(r"^[^\n|]+\|([^\n|]+)\|[^\n|]+$", topics_source.split("const TOPICS = `", 1)[1].split("`.trim()", 1)[0], re.M)
    if len(slugs) != 67 or len(GROUPS) != len(slugs) or len(entries) != 126:
        raise ValueError(f"Unexpected source lengths: topics={len(slugs)}, groups={len(GROUPS)}, videos={len(entries)}")
    output = ["// Curated topic-only video groups from Jeremy's IT Lab's public v1.1 playlist.", "// Video IDs and titles verified against the 126-entry playlist on 2026-12-02.", "const TOPIC_VIDEOS = {"]
    for index, (slug, group) in enumerate(zip(slugs, GROUPS)):
        videos = []
        for position in map(int, group.split(",")):
            entry = entries[position - 1]
            title = entry["title"]
            kind = "lab" if re.search(r"\b(lab|demo)\b", title, re.I) else "lesson"
            videos.append({"id": entry["id"], "title": title, "kind": kind})
        output.append(f"  'base-{index}': {json.dumps(videos, ensure_ascii=False, separators=(',', ':'))}, // {slug}")
    output.append("};")
    target = Path(__file__).parents[1] / "app/src/main/assets/videos.js"
    target.write_text("\n".join(output) + "\n", encoding="utf-8")
    print(f"Wrote {len(slugs)} topic groups to {target}")


if __name__ == "__main__":
    main()
