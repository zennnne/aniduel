"""Taste Card research (#107): read lists from AniList's public API into gitignored caches next to this file.

python3 -I fetch.py owner <name>          list + avatar + favourites of one user
python3 -I fetch.py following <name> <n>   n people <name> follows (seeded pick among public lists with >= 50 anime)
python3 -I fetch.py random <n> [min] [first]  n near-random users from short name searches (>= min anime, default 50),
                                            keys R<first>.. (default 1)
Writes list_<key>.json and users.json (key -> name, group). Names stay in the caches only; the doc uses group labels.
"""
import json, os, random, sys, time, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
_last = [0.0]


def gql(q, v):
    body = json.dumps({"query": q, "variables": v}).encode()
    for _ in range(8):
        wait = 2.1 - (time.time() - _last[0])
        if wait > 0: time.sleep(wait)
        _last[0] = time.time()
        req = urllib.request.Request("https://graphql.anilist.co", data=body, headers={
            "Content-Type": "application/json", "Accept": "application/json", "User-Agent": "tastecard-research/1.0"})
        try:
            d = json.load(urllib.request.urlopen(req, timeout=90))
            if d.get("errors"): raise RuntimeError(d["errors"])
            return d["data"]
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503):
                time.sleep(int(e.headers.get("Retry-After") or 10) + 1); continue
            if e.code == 404: return None
            raise
    raise RuntimeError("too many retries")


LQ = """query($u:String,$c:Int,$p:Int){ MediaListCollection(userName:$u,type:ANIME,chunk:$c,perChunk:$p){
 hasNextChunk lists{ entries{ mediaId status progress repeat score(format:POINT_10_DECIMAL)
  media{ id episodes duration format source meanScore popularity genres title{romaji english}
   tags{ name rank category isAdult isMediaSpoiler isGeneralSpoiler }
   relations{ edges{ relationType node{ id } } }
   staff(sort:[RELEVANCE],perPage:25){ edges{ role node{ id name{full} } } } } } } } }"""
UQ = """query($u:String){ User(name:$u){ id name avatar{large} statistics{anime{count meanScore}}
 favourites{ anime(perPage:25){ nodes{ id } } } } }"""


def fetch_list(user, per=500):
    out, c, t0 = {}, 1, time.time()
    while True:
        d = gql(LQ, {"u": user, "c": c, "p": per})["MediaListCollection"]
        for l in d["lists"]:
            for e in l["entries"]:
                out[e["mediaId"]] = e
        if not d["hasNextChunk"]: break
        c += 1
    print(f"  {user}: {len(out)} entries, {c} chunk(s) of {per}, {time.time() - t0:.0f}s", file=sys.stderr)
    return list(out.values())


def save_user(key, name, group):
    p = os.path.join(HERE, f"list_{key}.json")
    if not os.path.exists(p):
        u = gql(UQ, {"u": name})["User"]
        es = fetch_list(name)
        json.dump(dict(name=name, avatar=u["avatar"]["large"], favs=[n["id"] for n in u["favourites"]["anime"]["nodes"]],
                       entries=es), open(p, "w", encoding="utf-8"), ensure_ascii=False)
    users = json.load(open(os.path.join(HERE, "users.json"))) if os.path.exists(os.path.join(HERE, "users.json")) else {}
    users[key] = dict(name=name, group=group)
    json.dump(users, open(os.path.join(HERE, "users.json"), "w"), indent=1)


def has_public_list(name):
    try:
        d = gql("query($u:String){MediaListCollection(userName:$u,type:ANIME,chunk:1,perChunk:1){hasNextChunk}}", {"u": name})
        return d is not None and d.get("MediaListCollection") is not None
    except RuntimeError:
        return False


if __name__ == "__main__":
    cmd = sys.argv[1]
    random.seed(107)
    if cmd == "owner":
        save_user("owner", sys.argv[2], "owner")
    elif cmd == "following":
        uid = gql("query($u:String){User(name:$u){id}}", {"u": sys.argv[2]})["User"]["id"]
        cand, p = [], 1
        while True:
            d = gql("query($id:Int!,$p:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage} following(userId:$id){name statistics{anime{count}}}}}",
                    {"id": uid, "p": p})["Page"]
            cand += [u["name"] for u in d["following"] if u["statistics"]["anime"]["count"] >= 50]
            if not d["pageInfo"]["hasNextPage"]: break
            p += 1
        random.shuffle(cand)
        n, i = int(sys.argv[3]), 0
        print(f"{len(cand)} followed with >= 50 anime", file=sys.stderr)
        for name in cand:
            if i >= n: break
            if has_public_list(name):
                i += 1; save_user(f"F{i}", name, "followed")
    elif cmd == "random":
        n, i, seen = int(sys.argv[2]), 0, set()
        mn = int(sys.argv[3]) if len(sys.argv) > 3 else 50
        first = int(sys.argv[4]) if len(sys.argv) > 4 else 1
        if first > 1: random.seed(107 + first)
        users = json.load(open(os.path.join(HERE, "users.json")))
        seen |= {u["name"] for u in users.values()}
        letters = "abcdefghijklmnopqrstuvwxyz"
        while i < n:
            q = random.choice(letters) + random.choice(letters) + random.choice(letters)
            d = gql("query($s:String){Page(perPage:50){users(search:$s){name statistics{anime{count meanScore}}}}}", {"s": q})["Page"]["users"]
            pool = [u["name"] for u in d if u["statistics"]["anime"]["count"] >= mn and u["name"] not in seen]
            if not pool: continue
            name = random.choice(pool); seen.add(name)
            if has_public_list(name):
                save_user(f"R{first + i}", name, "random"); i += 1
