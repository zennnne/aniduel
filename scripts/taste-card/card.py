"""Taste Card research (#107): every box, Style item, Title and Taste Match worked out from the cached lists.

Import it (analyze.py does) or run `python3 -I card.py <key>` for one card. Every number #107 sets is in P.
"""
import json, math, os, random, re, sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))

P = dict(
    min_counted=20,        # counted titles for any card
    score_more=150,        # under this many counted titles: the score-more line under the card
    tag_rank=60,           # a tag counts on a title at this rank or above, not a spoiler
    tag_min_fr=8,          # Franchises a genre or tag needs
    tag_z=2.5,             # |z| to show a genre or tag; those that pass are ranked by mean Gap
    tag_max=3,
    crew_min_fr=4, crew_z=2.5, crew_max=3, crew_roles=("director", "music", "writer"),
    fit_min_fr=8, fit_z=2.5,
    min_distinct=3,        # distinct scores a list needs (one list scored all 77 titles 10, another used 2 values)
    hype_min_fr=100,       # Franchises for the hype meter (owner cut to 150 titles: label right 6 of 10, at 80: 2 of 10)
    hit_pop=150000,        # Least liked hit: popularity floor
    drops_min=5,           # drops (of shows longer than 4 episodes) for Decides fast
    guilty_mean=70, guilty_top=0.25, guilty_max=3,  # own top quarter (top 10% left 13 of 29 lists with none)
    signature_top=0.25,
    title_lean_z=1.5,      # Title noun only, when no box gives one
)

# Never on a card. Adult and Sexual Content tags are caught by isAdult / category; these are the rest.
BLOCK = {
    # sensitive
    "Rape", "Sexual Abuse", "Child Abuse", "Domestic Abuse", "Suicide", "Self-Harm", "Incest", "Torture",
    "Drugs", "Prostitution", "Nudity", "Ero Guro", "Slavery", "Terrorism", "Genocide", "Cannibalism",
    # not about the show's content (Technical tags) or about who is on screen rather than the story
    "Advertisement", "No Dialogue", "Graduation Project", "Mixed Media", "Vertical Video", "Puppetry", "Stop Motion",
    "Flash", "Rotoscoping", "Achromatic", "Full CGI", "CGI", "POV", "Non-fiction", "Anthology", "4-koma",
    # who is on screen rather than what the show is (Cast-Main Cast); they swamp the box on every list
    "Female Protagonist", "Male Protagonist", "Primarily Female Cast", "Primarily Male Cast", "Primarily Teen Cast",
    "Primarily Adult Cast", "Primarily Child Cast",
    # genre that is adult content
    "Hentai",
}
# Come out below Expectation for most lists, so they say nothing about one user (set by analyze.py --always-below).
# Rule: mean Gap negative on >= 65% of the 20 lists with 150+ counted titles and z <= -2 on >= 25%, or negative on >= 85%.
ALWAYS_BELOW = {"Female Harem", "Medieval", "Anti-Hero", "Magic", "Death Game", "Shounen",
                "Isekai", "Cohabitation", "Maids", "Steampunk"}

ROLE_RE = re.compile(r"\b(?:OP|ED)\d*\b")


def role_kind(role):
    base, _, par = role.partition(" (")
    if ROLE_RE.search(par) or re.search(r"opening|ending", par, re.I): return None
    if base in ("Director", "Chief Director", "Series Director"): return "director"
    if base == "Music": return "music"
    if base == "Series Composition": return "writer"
    return None


def load(key):
    return json.load(open(os.path.join(HERE, f"list_{key}.json"), encoding="utf-8"))


def blocked(t):
    return t["isAdult"] or t["category"] == "Sexual Content" or t["name"] in BLOCK


def wls(x, y, w):
    sw = sum(w); mx = sum(a * c for a, c in zip(x, w)) / sw; my = sum(a * c for a, c in zip(y, w)) / sw
    vx = sum(c * (a - mx) ** 2 for a, c in zip(x, w)); cxy = sum(c * (a - mx) * (b - my) for a, b, c in zip(x, y, w))
    b = cxy / vx if vx else 0.0
    return my - b * mx, b


def wcorr(x, y, w):
    sw = sum(w)
    if sw == 0 or len(x) < 3: return None
    mx = sum(a * c for a, c in zip(x, w)) / sw; my = sum(a * c for a, c in zip(y, w)) / sw
    vx = sum(c * (a - mx) ** 2 for a, c in zip(x, w)); vy = sum(c * (b - my) ** 2 for b, c in zip(y, w))
    if vx == 0 or vy == 0: return None
    return sum(c * (a - mx) * (b - my) for a, b, c in zip(x, y, w)) / math.sqrt(vx * vy)


def franchises(titles):
    """Franchise index per counted title: SEQUEL/PREQUEL chains among the counted titles."""
    ids = {t["id"]: i for i, t in enumerate(titles)}
    par = list(range(len(titles)))

    def f(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for i, t in enumerate(titles):
        for ed in t["m"]["relations"]["edges"]:
            j = ids.get(ed["node"]["id"])
            if j is not None and ed["relationType"] in ("SEQUEL", "PREQUEL"): par[f(i)] = f(j)
    return [f(i) for i in range(len(titles))]


class Card:
    def __init__(self, data, shuffle_seed=None, p=None, entries=None):
        self.p = dict(P, **(p or {}))
        self.data = data
        es = entries if entries is not None else data["entries"]
        self.watched = [e for e in es if e["status"] != "PLANNING"]
        ts = []
        for e in self.watched:
            m = e["media"]
            if e["score"] and e["score"] > 0 and m["meanScore"]:
                ts.append(dict(id=m["id"], s=e["score"] * 10, mean=m["meanScore"], m=m, e=e, adult="Hentai" in m["genres"]))
        self.titles = ts
        self.n = len(ts)
        if self.n < self.p["min_counted"] or len({t["s"] for t in ts}) < self.p["min_distinct"]:
            self.ok = False; return
        self.ok = True
        fr = franchises(ts)
        size = defaultdict(int)
        for r in fr: size[r] += 1
        for t, r in zip(ts, fr): t["fr"], t["w"] = r, 1 / size[r]
        self.n_fr = len(size)
        a, b = wls([t["mean"] for t in ts], [t["s"] for t in ts], [t["w"] for t in ts])
        self.a, self.b = a, b
        for t in ts: t["exp"] = a + b * t["mean"]; t["gap"] = t["s"] - t["exp"]
        if shuffle_seed is not None:  # null model: Gaps shuffled across Franchises (each keeps its titles together)
            rnd = random.Random(shuffle_seed)
            fm = defaultdict(list)
            for t in ts: fm[t["fr"]].append(t)
            roots = list(fm); vals = [sum(t["gap"] * t["w"] for t in fm[r]) for r in roots]
            rnd.shuffle(vals)
            for r, v in zip(roots, vals):
                for t in fm[r]: t["gap"] = v
        # sd of Franchise mean Gaps: the unit of the chance test
        fm = defaultdict(float)
        for t in ts: fm[t["fr"]] += t["gap"] * t["w"]
        vals = list(fm.values()); mu = sum(vals) / len(vals)
        self.sd_fr = math.sqrt(sum((v - mu) ** 2 for v in vals) / max(len(vals) - 1, 1)) or 1.0
        ss = sorted(t["s"] for t in ts)
        self.ss = ss

    # ---- one group (tag, genre, staff, format, source): Franchise-weighted mean Gap and its z
    def group_stats(self, members):
        """members: list of titles. Returns (mean gap, z, franchises)."""
        u = defaultdict(float); g = defaultdict(float)
        for t in members: u[t["fr"]] += t["w"]; g[t["fr"]] += t["w"] * t["gap"]
        su = sum(u.values())
        if su == 0: return 0, 0, 0
        mean = sum(g.values()) / su
        se = self.sd_fr * math.sqrt(sum(x * x for x in u.values())) / su
        return mean, (mean / se if se else 0), len(u)

    def groups(self, keyf):
        by = defaultdict(list)
        for t in self.titles:
            for k in set(keyf(t)): by[k].append(t)
        return {k: self.group_stats(v) for k, v in by.items()}

    def tag_keys(self, t, rank=None, block=True):
        rank = self.p["tag_rank"] if rank is None else rank
        ks = [("genre", g) for g in t["m"]["genres"] if not (block and g in BLOCK)]
        ks += [("tag", x["name"]) for x in t["m"]["tags"]
               if x["rank"] >= rank and not x["isMediaSpoiler"] and not x["isGeneralSpoiler"] and not (block and blocked(x))]
        return ks

    def taste(self, block=True, always_below=None):
        ab = ALWAYS_BELOW if always_below is None else always_below
        st = self.groups(lambda t: self.tag_keys(t, block=block))
        ok = [(k, v) for k, v in st.items() if v[2] >= self.p["tag_min_fr"] and abs(v[1]) >= self.p["tag_z"]]
        above = sorted([x for x in ok if x[1][1] > 0], key=lambda x: -x[1][0])[: self.p["tag_max"]]
        below = sorted([x for x in ok if x[1][1] < 0 and x[0][1] not in ab], key=lambda x: x[1][0])[: self.p["tag_max"]]
        return above, below, st

    def crew(self):
        def keys(t):
            out = set()
            for ed in t["m"]["staff"]["edges"]:
                k = role_kind(ed["role"])
                if k: out.add((k, ed["node"]["id"], ed["node"]["name"]["full"]))
            return out
        st = self.groups(keys)
        ok = [(k, v) for k, v in st.items() if v[2] >= self.p["crew_min_fr"] and v[1] >= self.p["crew_z"] and k[0] in self.p.get("crew_roles", ("director", "music"))]
        # one person once (a director who also composed counts for the stronger role)
        best = {}
        for k, v in sorted(ok, key=lambda x: -x[1][1]):
            best.setdefault(k[1], (k, v))
        return sorted(best.values(), key=lambda x: -x[1][1])[: self.p["crew_max"]], st

    def hype(self):
        ts = [t for t in self.titles if t["m"]["popularity"]]
        if len({t["fr"] for t in ts}) < self.p["hype_min_fr"]: return None
        x = [math.log10(t["m"]["popularity"]) for t in ts]; w = [t["w"] for t in ts]
        _, su = wls(x, [t["s"] for t in ts], w)
        _, sa = wls(x, [t["mean"] for t in ts], w)
        crowd = self.b * sa  # how much the user's Expectation moves per tenfold popularity
        ratio = su / crowd if crowd > 0.5 else None
        hits = [t for t in ts if t["m"]["popularity"] >= self.p["hit_pop"] and not t["adult"]]
        hit = min(hits, key=lambda t: t["gap"]) if hits else None
        return dict(slope_user=su, slope_crowd=crowd, slope_al=sa, ratio=ratio, gap_slope=su - crowd, hit=hit, n_hits=len(hits))

    def scoring(self):
        w = [t["w"] for t in self.titles]
        d = sum((t["s"] - t["mean"]) * c for t, c in zip(self.titles, w)) / sum(w)
        return d

    def drops(self):
        ds = [e for e in self.watched if e["status"] == "DROPPED" and not (e["media"]["episodes"] and e["media"]["episodes"] <= 4)]
        if len(ds) < self.p["drops_min"]: return dict(n=len(ds), ep=None)
        ps = sorted(max(e["progress"] or 0, 1) for e in ds)
        return dict(n=len(ds), ep=ps[min(len(ps) - 1, math.ceil(0.75 * len(ps)) - 1)])

    def quantile_cut(self, top):
        """Lowest score still in the user's own top `top` share."""
        return self.ss[max(0, math.ceil((1 - top) * len(self.ss)) - 1)]

    def signature(self):
        cut = self.quantile_cut(self.p["signature_top"])
        pool = [t for t in self.titles if t["s"] >= cut and not t["adult"]]  # no adult title is ever named on a card
        return max(pool, key=lambda t: t["gap"]) if pool else None

    def guilty(self):
        cut = self.quantile_cut(self.p["guilty_top"])
        sig = self.signature()
        pool = [t for t in self.titles if t["mean"] < self.p["guilty_mean"] and t["s"] >= cut and t is not sig and not t["adult"]]
        out, seen = [], set()  # one title per Franchise, and never the Signature
        for t in sorted(pool, key=lambda t: -t["gap"]):
            if t["fr"] not in seen and not (sig and t["fr"] == sig["fr"]): out.append(t); seen.add(t["fr"])
        return out, cut

    FMT = {"TV": "TV series", "TV_SHORT": "Short episodes", "MOVIE": "Movies", "OVA": "OVAs", "ONA": "Web series"}
    SRC = {"ORIGINAL": "Originals", "MANGA": "Manga adaptations", "LIGHT_NOVEL": "Light novel adaptations",
           "WEB_NOVEL": "Web novel adaptations", "VISUAL_NOVEL": "Visual novel adaptations", "VIDEO_GAME": "Game adaptations",
           "NOVEL": "Novel adaptations"}

    def best_fit(self):
        def keys(t):
            m = t["m"]; out = []
            if m["format"] in self.FMT: out.append(("format", m["format"]))
            if m["format"] in self.FMT and m["source"] in self.SRC: out.append(("source", m["source"]))
            return out
        st = self.groups(keys)
        ok = sorted([(k, v) for k, v in st.items() if v[2] >= self.p["fit_min_fr"] and v[1] >= self.p["fit_z"]], key=lambda x: -x[1][1])
        return ok[:2], st


def name(t):
    return t["m"]["title"]["english"] or t["m"]["title"]["romaji"]


if __name__ == "__main__":
    c = Card(load(sys.argv[1]))
    print(c.n, c.a, c.b)


# ---- words (#106 Word bank, band edges from #107)
def hype_label(h):
    if not h or h["ratio"] is None: return None
    r = h["ratio"]
    if r < -0.3: return "Against the grain"
    if r < 0.5: return "Hype-proof"
    if r < 0.85: return "Middle of the road"
    if r < 1.15: return "Follows the crowd"
    return "Rides the hype"


def meter(h):
    """0 = Follows the crowd, 1 = Own taste."""
    return max(0.0, min(1.0, (1.5 - h["ratio"]) / 2))


def scoring_label(d):
    if d <= -12: return "Strict, well below the crowd"
    if d <= -5: return "A bit stricter than the crowd"
    if d < 3: return "In line with the crowd"
    if d < 10: return "A bit kinder than the crowd"
    return "Generous, well above the crowd"


def drops_label(dr):
    if dr["n"] == 0: return "Sees it through", "Finished everything"
    if dr["ep"] is None: return "Sees it through", "Rarely drops a show"
    if dr["ep"] <= 3: return "Decides fast", f"Drops by episode {dr['ep']}"
    if dr["ep"] <= 6: return "Gives it time", f"Drops around episode {dr['ep']}"
    return "Holds on long", f"Drops after episode {dr['ep'] - 1}" if dr["ep"] > 7 else "Drops around episode 7"


FAMILIES = [
    ("Comfy Soul", "the cosy, gentle ones win you over",
     {"Iyashikei", "Cute Girls Doing Cute Things", "Rural", "Slice of Life", "Animals", "Outdoor Activities", "Coastal",
      "Camping", "Food", "Travel", "School Club", "Anthropomorphism", "Agriculture"}),
    ("Hopeless Romantic", "love stories land with you", {"Yuri", "Romance", "Shoujo", "LGBTQ+ Themes", "Boys' Love", "Josei"}),
    ("Oddity Collector", "the strange ones win you over", {"Denpa", "Surreal Comedy", "Avant Garde", "Meta", "Episodic", "Absurdist Humor"}),
    ("Mind-Game Addict", "a twist gets you every time", {"Psychological", "Mystery", "Thriller", "Mind Games", "Detective", "Crime"}),
    ("Deep Thinker", "the shows with big ideas score big", {"Philosophy", "Economics", "Politics", "Religion", "Existentialism"}),
    ("History Buff", "the past pulls you in", {"Historical", "Foreign", "War", "Samurai", "Military", "Mythology"}),
    ("Found-Family Softie", "stories about family hit home", {"Found Family", "Family Life", "Orphan", "Teacher", "Coming of Age"}),
    ("Tearjerker Seeker", "the sad ones hit hardest", {"Tragedy", "Drama"}),
    ("Laugh Hunter", "the funny ones score big", {"Comedy", "Parody", "Gag Humor", "Satire"}),
    ("Battle Junkie", "a good fight wins you over", {"Action", "Shounen", "Martial Arts", "Super Power", "Ninja", "Swordplay"}),
    ("Saturday-Morning Kid", "the shows made for kids still land with you", {"Kids", "Kaiju", "Henshin", "Superhero", "Tokusatsu"}),
    ("Mecha Pilot", "big robots win you over", {"Mecha", "Robots", "Real Robot", "Super Robot"}),
    ("Future Dreamer", "far futures pull you in", {"Sci-Fi", "Space", "Cyberpunk", "Artificial Intelligence", "Post-Apocalyptic", "Dystopian", "Time Manipulation"}),
    ("Underdog Cheerer", "a sports story lifts you", {"Sports", "Team Sports"}),
    ("World Wanderer", "other worlds pull you in", {"Fantasy", "Isekai", "Magic", "Lost Civilization", "Adventure", "Urban Fantasy"}),
    ("Dread Seeker", "the scary ones score big", {"Horror", "Gore", "Body Horror", "Survival"}),
    ("Stage Lover", "music and the stage move you", {"Music", "Idol"}),
    ("Grown-Up Viewer", "stories about adult life land with you", {"Seinen", "Work", "Primarily Adult Cast"}),
]


def family(tag):
    for noun, half, tags in FAMILIES:
        if tag in tags: return noun, half
    return None


def first_family(items, key):
    """items sorted strongest first; the first that belongs to a family, else Taste Explorer."""
    for k, v in sorted(items, key=key):
        f = family(k[1])
        if f: return v, f
    return (items[0][1], ("Taste Explorer", "you like what you like")) if items else None


CREW_NOUN = {"director": ("Auteur Chaser", "the directors you trust do"),
             "music": ("Soundtrack Devotee", "the music leads you"),
             "writer": ("Story Loyalist", "the writers you trust do")}
FIT_NOUN = {"MOVIE": ("Big-Screen Buff", "movies bring out your best scores"),
            "ORIGINAL": ("Original Seeker", "original stories win you over"),
            "ONA": ("Snack Watcher", "short web series suit you"), "TV_SHORT": ("Snack Watcher", "short episodes suit you"),
            "LIGHT_NOVEL": ("Light Novel Loyalist", "light novel adaptations suit you"),
            "VISUAL_NOVEL": ("Visual Novel Veteran", "visual novel adaptations suit you"),
            "MANGA": ("Manga Purist", "manga adaptations suit you")}
LEAD = {"Hype-proof": ("Hype-Proof", "hype doesn't sway your scores"),
        "Against the grain": ("Against-the-Grain", "you rate the less-known ones higher"),
        "Rides the hype": ("Crowd-Riding", "you enjoy what everyone's watching")}


def title(c, parts):
    """parts: dict from describe(). Returns (Title, sentence)."""
    h, sc, dr = parts["hype_label"], parts["scoring_label"], parts["drops"]
    if h in LEAD: lead = LEAD[h]
    elif sc.startswith("Strict"): lead = ("Hard-to-Please", "few shows earn your top scores")
    elif sc.startswith("Generous"): lead = ("Big-Hearted", "you give shows the benefit of the doubt")
    elif dr[0] == "Decides fast": lead = ("Quick-Draw", "you know in a few episodes")
    elif dr[0] == "Sees it through": lead = ("Never-Quit", "you see almost everything through")
    else: lead = ("Steady", "")
    cands = []  # (z, noun, half): strongest = clearest result (z), so crew's large Gaps don't always win
    if parts["crew"]:
        kinds = [k[0] for k, v in parts["crew"]]
        top = max(set(kinds), key=kinds.count)
        cands.append((max(v[1] for k, v in parts["crew"]), *CREW_NOUN[top]))
    if parts["above"]:
        v, f = first_family(parts["above"], key=lambda x: -x[1][1])
        cands.append((v[1], *f))
    if parts["fit"]:
        k, v = parts["fit"][0]
        if k[1] in FIT_NOUN: cands.append((v[1], *FIT_NOUN[k[1]]))
    if not cands and parts.get("lean"):  # nothing passed: the Title may lean on the top tags at a looser bar (never shown)
        v, f = first_family(parts["lean"], key=lambda x: -x[1][0])
        cands.append((v[1], *f))
    noun = max(cands)[1:] if cands else ("Watcher", "")
    if lead[0] == "Steady" and noun[0] == "Watcher": return "The Steady Watcher", "Your scores follow the crowd's, and no kind of show stands out."
    halves = [x for x in (lead[1], noun[1]) if x]
    sent = "; ".join(halves)
    return f"The {lead[0]} {noun[0]}", sent[0].upper() + sent[1:] + "."


def describe(c):
    above, below, _ = c.taste()
    crew, _ = c.crew()
    h = c.hype()
    fit, _ = c.best_fit()
    g, _ = c.guilty()
    d = dict(n=c.n, above=above, below=below, crew=crew, hype=h, hype_label=hype_label(h),
             scoring=c.scoring(), scoring_label=scoring_label(c.scoring()), drops=drops_label(c.drops()),
             signature=c.signature(), guilty=g[: c.p["guilty_max"]], fit=fit, score_more=c.n < c.p["score_more"])
    _, _, st = c.taste()
    loose = [(k, v) for k, v in st.items() if v[2] >= c.p["tag_min_fr"] and v[1] >= c.p["title_lean_z"]]
    d["lean"] = loose
    d["title"] = title(c, d)
    return d
