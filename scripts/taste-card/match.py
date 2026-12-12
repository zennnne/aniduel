"""Taste Match (#107): two Cards -> parts and %. Imported by analyze.py; run alone for the pair table."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import copy, json, math, random
from card import *

M = dict(profile_min_fr=4, k_shared=30)


def profile(c):
    st = c.groups(lambda t: c.tag_keys(t))
    return {k: v for k, v in st.items() if v[2] >= M["profile_min_fr"]}


def match_parts(a, b):
    ga = {t["id"]: t for t in a.titles}
    shared = [(ga[t["id"]], t) for t in b.titles if t["id"] in ga]
    frs = {x["fr"] for x, _ in shared}
    r1 = wcorr([x["gap"] for x, _ in shared], [y["gap"] for _, y in shared], [min(x["w"], y["w"]) for x, y in shared]) if len(frs) >= 5 else None
    pa, pb = profile(a), profile(b)
    common = [k for k in pa if k in pb]
    r2 = wcorr([pa[k][0] for k in common], [pb[k][0] for k in common], [1.0] * len(common)) if len(common) >= 10 else None
    return r1, r2, len(frs), len(common)


def combine(r1, r2, ns):
    if r1 is None and r2 is None: return None
    if r1 is None: return r2
    if r2 is None: return r1
    w = ns / (ns + M["k_shared"])
    return w * r1 + (1 - w) * r2


def to_pct(r):
    # straight lines between these points, set on the 351 pairs: a typical pair of strangers lands near 45%,
    # the closest followed pairs in the 80s-90s, a list against its own shifted copy at 100
    pts = [(-0.3, 5), (-0.1, 30), (0.0, 45), (0.15, 62), (0.3, 78), (0.6, 93), (1.0, 100)]
    if r <= pts[0][0]: return pts[0][1]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if r <= x1: return round(y0 + (y1 - y0) * (r - x0) / (x1 - x0))
    return 100


def disagree(a, b):
    ga = {t["id"]: t for t in a.titles}
    shared = [(ga[t["id"]], t) for t in b.titles if t["id"] in ga]
    if not shared: return None
    x, y = max(shared, key=lambda p: abs(p[0]["gap"] - p[1]["gap"]))
    return name(x), ("A" if x["gap"] > y["gap"] else "B"), x["s"], y["s"]


def shifted(data, f):
    d = copy.deepcopy(data)
    for e in d["entries"]:
        if e["score"]: e["score"] = max(0.1, min(10.0, round(f(e["score"]), 1)))
    return d


if __name__ == "__main__":
    users = json.load(open(os.path.join(HERE, "users.json")))
    cards = {k: Card(load(k)) for k in users}
    cards = {k: c for k, c in cards.items() if c.ok and len({t["s"] for t in c.titles}) >= 3}
    big = [k for k, c in cards.items() if c.n >= 150]
    rows = []
    ks = sorted(cards)
    for i, x in enumerate(ks):
        for y in ks[i + 1:]:
            r1, r2, ns, nc = match_parts(cards[x], cards[y])
            r = combine(r1, r2, ns)
            rows.append((x, y, r1, r2, ns, nc, r))
    rs = sorted(r[6] for r in rows if r[6] is not None)
    q = lambda p: rs[int(p * (len(rs) - 1))]
    print(len(rows), "pairs; combined r quantiles 10/25/50/75/90/max:", [round(q(p), 2) for p in (.1, .25, .5, .75, .9, 1)])
    print("pct quantiles:", [to_pct(q(p)) for p in (.1, .25, .5, .75, .9, 1)])
    ff = [r[6] for r in rows if r[0][0] in "Fo" and r[1][0] in "Fo" and r[6] is not None]
    rr = [r[6] for r in rows if r[0][0] == "R" and r[1][0] == "R" and r[6] is not None]
    print("median pct owner+followed pairs", to_pct(sorted(ff)[len(ff)//2]), "random pairs", to_pct(sorted(rr)[len(rr)//2]))
    print("pairs with r1 (>=5 shared Franchises):", sum(r[2] is not None for r in rows), "with r2:", sum(r[3] is not None for r in rows), "neither:", sum(r[6] is None for r in rows))
    for k in ("owner", "F9", "R21"):
        top = sorted([r for r in rows if k in r[:2] and r[6] is not None], key=lambda r: -r[6])
        print(k, "best", [(r[1] if r[0] == k else r[0], to_pct(r[6]), r[4]) for r in top[:3]], "worst", [(r[1] if r[0] == k else r[0], to_pct(r[6]), r[4]) for r in top[-2:]])
    base = load("owner")
    for label, f in [("+1.5 every score", lambda s: s + 1.5), ("x0.6 + 3", lambda s: s * 0.6 + 3), ("+noise sd 1", lambda s, R=random.Random(1): s + R.gauss(0, 1))]:
        c2 = Card(shifted(base, f)); r1, r2, ns, nc = match_parts(cards["owner"], c2)
        print("owner vs copy", label, "r1", round(r1, 3), "r2", round(r2, 3), "pct", to_pct(combine(r1, r2, ns)))
    print("disagree owner vs F9:", disagree(cards["owner"], cards["F9"]))
