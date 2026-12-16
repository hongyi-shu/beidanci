"""把 ECDICT 的 ecdict.csv 转成按前两个字母分片的 JSON。
用法: python -I scripts/build-dict.py <ecdict.csv> <输出目录>"""
import csv, json, re, sys
from collections import defaultdict
from pathlib import Path

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)

def shard(key):
    k = re.sub(r"[^a-z]", "", key)[:2]
    return k if len(k) == 2 else "_"

def clean(text):
    lines = [x.strip() for x in text.replace("\\r", "").replace("\\n", "\n").split("\n") if x.strip()]
    main = [x for x in lines if not x.startswith("[网络]")]
    return "\n".join(main or lines)

best, common = {}, []
num = lambda s: int(s) if s.isdigit() else 0
with src.open(encoding="utf-8", newline="") as f:
    for r in csv.DictReader(f):
        word, text = r["word"].strip(), clean(r["translation"])
        if not word or not text or len(word) > 60:
            continue
        key = re.sub(r"\s+", " ", word.lower())
        freq = num(r["bnc"]) + num(r["frq"])
        # 大小写不同的同形词，优先小写词条，其次有词频的
        rank = (word == key, freq > 0, len(text))
        if key in best and best[key][0] >= rank:
            continue
        lemma = re.search(r"(?:^|/)0:([^/]+)", r["exchange"])
        best[key] = (rank, [r["phonetic"].strip().replace("\u04d9", "\u0259"), text] + ([lemma[1]] if lemma else []))
        if "cet4" in r["tag"] and not lemma and " " not in key:
            common.append([key, text.split("\n")[0]])

shards = defaultdict(dict)
for key, (_, entry) in best.items():
    shards[shard(key)][key] = entry
for name, data in shards.items():
    (out / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
(out / "index.json").write_text(json.dumps({"shards": sorted(shards), "common": common[::8]}, ensure_ascii=False), encoding="utf-8")
sizes = sorted(((p.stat().st_size, p.name) for p in out.glob("*.json")), reverse=True)
print(len(best), "词条", len(shards), "分片", sum(s for s, _ in sizes) // 1024, "KB 最大", sizes[:3], "common", len(common[::8]))
