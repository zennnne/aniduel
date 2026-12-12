import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""#107: the chance test for tags: how many genres and tags pass on real lists vs Gaps shuffled across Franchises."""
import json
from card import *
users = json.load(open("users.json"))
big = [k for k in users if (c := Card(load(k))).ok and c.n >= 150]
print(len(big), "lists with >= 150 counted")
MF = [4, 6, 8, 10, 15]; ZT = [2.0, 2.5, 3.0, 3.5]
real = {(m, z): [] for m in MF for z in ZT}; null = {(m, z): [] for m in MF for z in ZT}
for k in big:
    for seed in [None] + list(range(20)):
        c = Card(load(k), shuffle_seed=seed)
        st = c.groups(lambda t: c.tag_keys(t))
        for m in MF:
            for z in ZT:
                n = sum(1 for v in st.values() if v[2] >= m and abs(v[1]) >= z)
                (real if seed is None else null)[(m, z)].append(n)
print("min_fr z | real median per list | null mean per list | share of real that is noise")
for m in MF:
    for z in ZT:
        r = sorted(real[(m, z)]); nm = sum(null[(m, z)]) / len(null[(m, z)])
        print(m, z, "|", r[len(r)//2], "| %.2f" % nm, "| %.0f%%" % (100 * nm / max(sum(r)/len(r), 0.01)))
