import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""#107: the Expectation fit (intercept, slope, R², mean score minus AniList) on every cached list."""
import json, sys
from card import *
users = json.load(open("users.json"))
keys = sorted(users, key=lambda k: (users[k]["group"], int(k[1:]) if k[1:].isdigit() else 0))
print("key grp n fr distinct a b r2 mean-AL")
for k in keys:
    c = Card(load(k))
    if not c.ok:
        print(k, users[k]["group"][0], c.n, "NO CARD"); continue
    ts = c.titles
    w = [t["w"] for t in ts]; my = sum(t["s"]*t["w"] for t in ts)/sum(w)
    sst = sum(t["w"]*(t["s"]-my)**2 for t in ts); sse = sum(t["w"]*t["gap"]**2 for t in ts)
    print(k, users[k]["group"][0], c.n, c.n_fr, len(set(t["s"] for t in ts)), round(c.a,1), round(c.b,2), (round(1-sse/sst,2) if sst else "flat"), round(c.scoring(),1), round(c.sd_fr,1))
