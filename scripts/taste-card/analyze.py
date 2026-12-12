"""Taste Card research (#107): what every cached list's card would say, and how often each word fires.
python3 -I analyze.py [--names]   (--names prints AniList names; the doc uses group labels only)"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json
from collections import Counter
from card import *

users = json.load(open(os.path.join(HERE, "users.json")))
order = lambda k: ({"owner": 0, "followed": 1, "random": 2}[users[k]["group"]], int(k[1:]) if k[1:].isdigit() else 0)
cnt = Counter(); shown = 0
for k in sorted(users, key=order):
    c = Card(load(k)); label = users[k]["name"] if "--names" in sys.argv else k
    if not c.ok:
        why = "no counted titles" if c.n == 0 else (f"{c.n} counted titles" if c.n < c.p["min_counted"] else f"{c.n} counted titles, only {len({t['s'] for t in c.titles})} distinct score(s)")
        print(f"- **{label}**: no card ({why})."); cnt["no card"] += 1; continue
    shown += 1
    d = describe(c)
    fr = lambda xs: ", ".join(x[0][1].replace("_", " ").title() if x[0][0] in ("format", "source") else x[0][1] for x in xs)
    parts = [f"**{d['title'][0]}** ({d['title'][1]})"]
    if d["above"] or d["below"]: parts.append(f"Taste: above {fr(d['above']) or '-'}; below {fr(d['below']) or '-'}")
    else: cnt["taste off"] += 1
    if d["crew"]: parts.append("Crew: " + ", ".join(f"{k[2]} ({k[0]})" for k, v in d["crew"]))
    else: cnt["crew off"] += 1
    if d["hype_label"]:
        parts.append(f"Hype: {d['hype_label']}" + (f", least liked hit {name(d['hype']['hit'])}" if d["hype"]["hit"] else ""))
    else: cnt["hype off"] += 1
    sig = d["signature"]
    parts.append(f"Signature: {name(sig)}; Scoring: {d['scoring_label']}; {d['drops'][0]}: {d['drops'][1]}")
    parts.append("Guilty: " + (", ".join(name(t) for t in d["guilty"]) or "none"))
    if d["fit"]: parts.append("Best fit: " + " & ".join(Card.FMT.get(k[1]) or Card.SRC.get(k[1]) for k, v in d["fit"]))
    if d["score_more"]: parts.append("_score-more line_")
    print(f"- **{label}** ({c.n} counted): " + ". ".join(parts) + ".")
    cnt["title:" + d["title"][0]] += 1; cnt["lead:" + d["title"][0].split()[1]] += 1
    cnt["noun:" + " ".join(d["title"][0].split()[2:])] += 1
    cnt["hype:" + str(d["hype_label"])] += 1; cnt["scoring:" + d["scoring_label"]] += 1; cnt["drops:" + d["drops"][0]] += 1
    for k_, v in d["above"]: cnt["above:" + k_[1]] += 1
    for k_, v in d["below"]: cnt["below:" + k_[1]] += 1
    cnt["guilty none" if not d["guilty"] else "guilty some"] += 1
print(f"\n{shown} cards")
for k, v in sorted(cnt.items()): print(f"  {k}: {v}")
