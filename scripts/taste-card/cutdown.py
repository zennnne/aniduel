"""#107: the owner's list cut down to n counted titles (10 random cuts each): what survives and does it agree with the full card."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import random
from card import *
key = sys.argv[1] if len(sys.argv) > 1 else "owner"
data = load(key); full = describe(Card(data))
fa = {k[1] for k, v in full["above"]}; fb = {k[1] for k, v in full["below"]}; fc = {k[2] for k, v in full["crew"]}
counted = [e for e in data["entries"] if e["status"] != "PLANNING" and e["score"] and e["media"]["meanScore"]]
other = [e for e in data["entries"] if e not in counted]
print("n | taste shown | above agrees | below agrees | wrong chips | crew shown (agrees) | hype same | scoring same | drops shown | title same")
for n in (20, 50, 80, 150, 300, 500):
    agg = dict(t=0, aa=0, ba=0, wrong=0, chips=0, c=0, ca=0, h=0, s=0, d=0, ti=0)
    for seed in range(10):
        sub = random.Random(seed).sample(counted, n)
        drops = [e for e in other if e["status"] == "DROPPED"]
        c = Card(data, entries=sub + drops)
        if not c.ok: continue
        d = describe(c)
        a = {k[1] for k, v in d["above"]}; b = {k[1] for k, v in d["below"]}; cr = {k[2] for k, v in d["crew"]}
        agg["t"] += bool(a or b); agg["aa"] += bool(a & fa); agg["ba"] += bool(b & fb)
        # a chip is wrong when the full list puts that tag on the other side or doesn't show it at all with |z|<1
        _, _, fst = Card(data).taste()
        for side, chips in ((1, a), (-1, b)):
            for t in chips:
                agg["chips"] += 1
                fv = [v for k, v in fst.items() if k[1] == t]
                if not fv or fv[0][1] * side < 1: agg["wrong"] += 1
        agg["c"] += bool(cr); agg["ca"] += bool(cr & fc)
        agg["h"] += d["hype_label"] == full["hype_label"]; agg["s"] += d["scoring_label"] == full["scoring_label"]
        agg["d"] += d["drops"][1] == full["drops"][1]; agg["ti"] += d["title"][0] == full["title"][0]
    print(n, "|", agg["t"], "|", agg["aa"], "|", agg["ba"], "|", f"{agg['wrong']}/{agg['chips']}", "|", f"{agg['c']} ({agg['ca']})", "|", agg["h"], "|", agg["s"], "|", agg["d"], "|", agg["ti"])
print("full:", full["title"][0], fa, fb, fc, full["hype_label"], full["scoring_label"])
