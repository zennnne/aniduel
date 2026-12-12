import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""#107: tags that come out below Expectation for most lists (candidates for ALWAYS_BELOW), and the owner's tag table."""
import json
from collections import Counter
from card import *
users = json.load(open("users.json"))
cat = {}
for k in users:
    for e in load(k)["entries"]:
        for t in e["media"]["tags"]: cat[t["name"]] = t["category"]
print("Cast-Main Cast:", sorted(t for t, c in cat.items() if c == "Cast-Main Cast"))
big = [k for k in users if (c := Card(load(k))).ok and c.n >= 150]
neg, sig, have, pos = Counter(), Counter(), Counter(), Counter()
for k in big:
    c = Card(load(k)); st = c.groups(lambda t: c.tag_keys(t))
    for kk, v in st.items():
        if v[2] >= 8:
            have[kk[1]] += 1; neg[kk[1]] += v[0] < 0; sig[kk[1]] += v[1] <= -2; pos[kk[1]] += v[1] >= 2
rows = [(t, have[t], neg[t]/have[t], sig[t]/have[t], pos[t]) for t in have if have[t] >= 8]
rows.sort(key=lambda r: -r[2])
for r in rows[:30]: print(f"  {r[0]} [{cat.get(r[0],'genre')}]: lists {r[1]}, neg {r[2]:.0%}, z<=-2 {r[3]:.0%}, z>=2 in {r[4]}")
c = Card(load("owner"))
st = c.groups(lambda t: c.tag_keys(t))
print("\nowner |z|>=2.5, fr>=4:")
for kk, v in sorted(st.items(), key=lambda x: -x[1][1]):
    if abs(v[1]) >= 2.5 and v[2] >= 4: print(f"  {kk[1]}: gap {v[0]:+.1f} z {v[1]:+.1f} fr {v[2]}")
