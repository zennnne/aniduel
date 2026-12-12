import { describe, expect, it } from 'vitest'
import { loadTasteCard, type TasteCard, type TasteCardLoad } from './loadTasteCard.ts'
import { MIN_DISTINCT_SCORES } from './expectation.ts'
import { MIN_COUNTED } from './numbers.ts'

type Call = { init: RequestInit; body: { query: string; variables: Record<string, unknown> } }
type Canned = { status?: number; json: unknown }

// A fake `fetch` that records every request and answers from a queue of responses.
function fakeFetch(...responses: Canned[]) {
  const calls: Call[] = []
  const fetch = async (_url: string | URL | Request, init?: RequestInit) => {
    calls.push({ init: init ?? {}, body: JSON.parse(String(init?.body)) })
    const next = responses.shift()
    if (!next) throw new Error('unexpected request')
    return new Response(JSON.stringify(next.json), { status: next.status ?? 200, headers: { 'Content-Type': 'application/json' } })
  }
  return { fetch: fetch as typeof globalThis.fetch, calls }
}

/** A staff credit: who, and the role as AniList writes it. */
type Credit = { id: number; role: string; name?: string }

type EntryOptions = {
  status?: string
  repeat?: number
  meanScore?: number | null
  progress?: number
  episodes?: number | null
  genres?: string[]
  /** Ids of the titles this one is a sequel of. */
  sequelOf?: number[]
  format?: string
  /** Tags at rank 80 in place of the default Iyashikei. */
  tags?: string[]
  popularity?: number | null
  staff?: Credit[]
}

// One entry the way AniList's MediaListCollection returns it with Taste Card's fields; `score` on the 10-point scale.
function entry(mediaId: number, score: number, options: EntryOptions = {}) {
  return {
    mediaId,
    status: options.status ?? 'COMPLETED',
    score,
    progress: options.progress ?? 12,
    repeat: options.repeat ?? 0,
    media: {
      id: mediaId,
      title: { romaji: `Title ${mediaId}`, english: null, native: null },
      coverImage: { large: `https://img/${mediaId}.jpg`, color: '#e4a15d' },
      bannerImage: null,
      siteUrl: `https://anilist.co/anime/${mediaId}`,
      episodes: options.episodes === undefined ? 12 : options.episodes,
      duration: 24,
      meanScore: options.meanScore === undefined ? 70 : options.meanScore,
      popularity: options.popularity === undefined ? 1000 : options.popularity,
      genres: options.genres ?? ['Drama'],
      relations: { edges: (options.sequelOf ?? []).map((id) => ({ relationType: 'PREQUEL', node: { id } })) },
      tags: (options.tags ?? ['Iyashikei']).map((name) => ({
        name,
        rank: 80,
        category: 'Theme-Slice of Life',
        isAdult: false,
        isMediaSpoiler: false,
        isGeneralSpoiler: false,
      })),
      format: options.format ?? 'TV',
      source: 'MANGA',
      staff: {
        edges: (options.staff ?? []).map(({ id, role, name }) => ({
          role,
          node: { id, name: { full: name ?? `Staff ${id}` }, image: { large: `https://face/${id}` }, siteUrl: `https://anilist.co/staff/${id}` },
        })),
      },
    },
  }
}

function listChunk(hasNextChunk: boolean, entries: unknown[]): Canned {
  return { json: { data: { MediaListCollection: { hasNextChunk, lists: [{ entries }] } } } }
}

const AVATAR = 'https://s4.anilist.co/file/anilistcdn/user/avatar/large/zen.png'

function favouritesPage(hasNextPage: boolean, ids: number[], name = 'Zen'): Canned {
  const anime = { pageInfo: { hasNextPage }, nodes: ids.map((id) => ({ id })) }
  return { json: { data: { User: { name, avatar: { large: AVATAR }, favourites: { anime } } } } }
}

/** Twenty scored titles, ids 1 to 20, scores 5.0 to 6.9 so none outranks a title a test adds. */
const enough = () => Array.from({ length: 20 }, (_, i) => entry(i + 1, 5 + i / 10))

function card(loaded: TasteCardLoad): TasteCard {
  if (!loaded.ok) throw new Error(`expected a card, got ${loaded.failure.kind}`)
  return loaded.result
}

async function load(entries: unknown[], favourites: number[] = []): Promise<TasteCard> {
  const { fetch } = fakeFetch(listChunk(false, entries), favouritesPage(false, favourites))
  return card(await loadTasteCard({ fetch, token: null }, 'zen'))
}

const top3Ids = (result: TasteCard) => result.top3.map((title) => title.mediaId)

describe('loadTasteCard: the header', () => {
  it('gives the user’s name as AniList writes it and their avatar', async () => {
    const result = await load(enough())
    expect(result).toMatchObject({ userName: 'Zen', avatar: AVATAR })
  })
})

describe('loadTasteCard: the Top 3', () => {
  it('is the user’s favourites, in their order', async () => {
    expect(top3Ids(await load(enough(), [7, 3, 12, 4]))).toEqual([7, 3, 12])
  })

  it('fills up from the highest scores after the favourites', async () => {
    const list = [...enough(), entry(50, 9), entry(51, 8.5)]
    expect(top3Ids(await load(list, [7]))).toEqual([7, 50, 51])
  })

  it('breaks a tie in score by more rewatches', async () => {
    const list = [...enough(), entry(50, 9), entry(51, 9, { repeat: 2 }), entry(52, 9, { repeat: 1 })]
    expect(top3Ids(await load(list))).toEqual([51, 52, 50])
  })

  it('skips a favourite still on Planning, or not on the list', async () => {
    const list = [...enough(), entry(50, 0, { status: 'PLANNING' }), entry(51, 9)]
    expect(top3Ids(await load(list, [50, 999, 4]))).toEqual([4, 51, 20])
  })

  it('takes an unscored favourite but no unscored title to fill up', async () => {
    const list = [...enough(), entry(50, 0), entry(51, 0, { repeat: 5 })]
    expect(top3Ids(await load(list, [50]))).toEqual([50, 20, 19])
  })
})

describe('loadTasteCard: the counted titles', () => {
  it('counts watched titles with the user’s score and AniList’s', async () => {
    const list = [...enough(), entry(50, 8, { meanScore: null }), entry(51, 8, { status: 'PLANNING' }), entry(52, 0), entry(53, 7, { status: 'DROPPED' })]
    const result = await load(list)
    expect(result.counted.map((title) => title.mediaId)).toEqual([...enough().map((e) => e.mediaId), 53])
    expect(result.scoredCount).toBe(22) // the title AniList hasn't scored is still one the user scored
  })

  it(`needs at least ${MIN_COUNTED}`, async () => {
    const short = enough().slice(1)
    const { fetch } = fakeFetch(listChunk(false, [...short, entry(50, 8, { meanScore: null })]), favouritesPage(false, []))
    expect(await loadTasteCard({ fetch, token: null }, 'zen')).toEqual({ ok: false, failure: { kind: 'too-few-scored', scored: MIN_COUNTED - 1 } })
    expect((await load(enough())).counted).toHaveLength(MIN_COUNTED)
  })

  it(`leaves off what needs Gaps when the scores take fewer than ${MIN_DISTINCT_SCORES} values, and reads the rest`, async () => {
    const two = Array.from({ length: 30 }, (_, i) => entry(i + 1, i % 2 ? 10 : 9, { meanScore: 70 }))
    const { style, title } = await load(two)
    expect(style).toMatchObject({ signature: null, guilty: [], scoring: 'Generous, well above the crowd' })
    expect(title.title).toBe('The Big-Hearted Watcher')
  })
})

function crewList(crewed: (i: number) => Credit[] = () => [], n = 40) {
  return Array.from({ length: n }, (_, k) => {
    const i = k + 1
    const meanScore = 55 + (i % 8) * 4
    const credits = crewed(i)
    const lift = credits.length > 0 ? 2 : 0
    return entry(i, Math.min(10, meanScore / 10 + ((i * 7) % 5) / 5 - 0.4 + lift), { meanScore, staff: credits })
  })
}

const crewNames = (result: TasteCard) => result.crew.map(({ name, role }) => `${name} (${role})`)

describe('loadTasteCard: Favourite crew', () => {
  const ikuhara = { id: 100, name: 'Kunihiko Ikuhara' }
  const kanno = { id: 200, name: 'Yoko Kanno' }
  const okada = { id: 300, name: 'Mari Okada' }
  const yamada = { id: 400, name: 'Naoko Yamada' }

  it('names Directors, composers (Music) and series writers whose shows sit well above Expectation', async () => {
    const result = await load(
      crewList((i) => [
        ...(i <= 4 ? [{ ...ikuhara, role: 'Director' }] : []),
        ...(i >= 5 && i <= 9 ? [{ ...kanno, role: 'Music' }] : []),
        ...(i >= 10 && i <= 14 ? [{ ...okada, role: 'Series Composition' }] : []),
      ]),
    )
    expect(crewNames(result).sort()).toEqual(['Kunihiko Ikuhara (director)', 'Mari Okada (writer)', 'Yoko Kanno (music)'])
    expect(result.crew[0]).toMatchObject({ id: expect.any(Number), image: expect.stringContaining('https://face/'), siteUrl: expect.stringContaining('/staff/') })
  })

  it('takes Chief and Series Directors and a Director credited for some episodes', async () => {
    const roles = ['Chief Director', 'Series Director', 'Director (eps 1-6)', 'Director']
    const result = await load(crewList((i) => (i <= 4 ? [{ ...ikuhara, role: roles[i - 1] }] : [])))
    expect(crewNames(result)).toEqual(['Kunihiko Ikuhara (director)'])
  })

  it('leaves out a credit for an opening or ending, and other roles', async () => {
    const roles = ['Director (OP)', 'Music (ED2)', 'Director (Opening)', 'Episode Director', 'Theme Song Performance', 'Original Creator']
    const result = await load(crewList((i) => (i <= 6 ? [{ ...ikuhara, role: roles[i - 1] }] : [])))
    expect(result.crew).toEqual([])
  })

  it('counts a person once per title, however many credits they have on it', async () => {
    const once = await load(crewList((i) => (i <= 5 ? [{ ...ikuhara, role: 'Director' }] : [])))
    const twice = await load(crewList((i) => (i <= 5 ? [{ ...ikuhara, role: 'Director' }, ...(i === 1 ? [{ ...ikuhara, role: 'Chief Director' }] : [])] : [])))
    expect(twice.crew).toEqual(once.crew)
  })

  it('needs 3 Franchises: a sequel is the same Franchise', async () => {
    const two = await load(crewList((i) => (i <= 2 ? [{ ...ikuhara, role: 'Director' }] : [])))
    expect(two.crew).toEqual([])
    const threeWithSequel = crewList((i) => (i <= 3 ? [{ ...ikuhara, role: 'Director' }] : []))
    const sequel = threeWithSequel[2] as ReturnType<typeof entry>
    sequel.media.relations.edges.push({ relationType: 'PREQUEL', node: { id: 2 } })
    expect((await load(threeWithSequel)).crew).toEqual([])
    const three = await load(crewList((i) => (i <= 3 ? [{ ...ikuhara, role: 'Director' }] : [])))
    expect(three.crew).toMatchObject([{ name: 'Kunihiko Ikuhara', franchises: 3 }])
  })

  it('needs shows clearly above Expectation, not just above', async () => {
    const list = crewList((i) => (i <= 6 ? [{ ...ikuhara, role: 'Director' }] : []))
    for (const e of list.slice(0, 6) as Array<ReturnType<typeof entry>>) e.score -= 1.8
    expect((await load(list)).crew).toEqual([])
  })

  it('shows the strongest 3, strongest first, each person once for their stronger role', async () => {
    const result = await load(
      crewList((i) => [
        ...(i <= 8 ? [{ ...yamada, role: 'Director' }] : []),
        ...(i >= 9 && i <= 14 ? [{ ...ikuhara, role: 'Director' }] : []),
        ...(i >= 15 && i <= 19 ? [{ ...kanno, role: 'Music' }] : []),
        ...(i >= 20 && i <= 23 ? [{ ...okada, role: 'Series Composition' }] : []),
        ...(i >= 24 && i <= 29 ? [{ ...yamada, role: 'Music' }] : []),
      ], 150),
    )
    expect(crewNames(result)).toEqual(['Naoko Yamada (director)', 'Kunihiko Ikuhara (director)', 'Yoko Kanno (music)'])
    expect(result.crew.map((pick) => pick.z)).toEqual([...result.crew.map((pick) => pick.z)].sort((a, b) => b - a))
    // Mostly directors: the Title's noun.
    expect(result.title.title).toMatch(/ Auteur Chaser$/)
  })
})

// A list of `n` shows spread from 1,000 to 1,000,000 popularity, AniList's mean rising 5 points per tenfold popularity,
// plus a part of its own (`own`) that has nothing to do with popularity. The user's score is `scoreOf(own, log10 pop)` on 0-100.
function hypeList(scoreOf: (own: number, logPop: number) => number, n = 120) {
  return Array.from({ length: n }, (_, k) => {
    const i = k + 1
    const logPop = 3 + (3 * (k % 40)) / 39
    const own = ((i * 7) % 31) - 15
    const meanScore = Math.round(45 + 5 * logPop + own)
    const score = Math.round(Math.max(1, Math.min(100, scoreOf(own, logPop)))) / 10
    return entry(i, score, { meanScore, popularity: Math.round(10 ** logPop) })
  })
}

describe('loadTasteCard: Versus the hype', () => {
  it('puts a list that follows popularity as AniList does at Follows the crowd', async () => {
    const { hype } = await load(hypeList((own, lp) => 40 + 5 * lp + own))
    expect(hype).toMatchObject({ label: 'Follows the crowd', line: 'Your scores rise with a show’s popularity, as AniList’s do' })
    expect(hype!.ratio).toBeCloseTo(1, 1)
    expect(hype!.meter).toBeCloseTo(0.25, 1)
  })

  it('puts a list that ignores popularity at Hype-proof', async () => {
    const { hype } = await load(hypeList((own) => 60 + own))
    expect(hype).toMatchObject({ label: 'Hype-proof', line: 'A show’s popularity doesn’t move your score' })
    expect(hype!.meter).toBeGreaterThan(0.6)
  })

  it('gives the Title its lead word', async () => {
    expect((await load(hypeList((own) => 60 + own))).title.title).toMatch(/^The Hype-Proof /)
    expect((await load(hypeList((own, lp) => 110 - 10 * lp + own))).title.title).toMatch(/^The Against-the-Grain /)
  })

  it('puts a list that goes against popularity at Against the grain, the meter at Own taste', async () => {
    const { hype } = await load(hypeList((own, lp) => 110 - 10 * lp + own))
    expect(hype).toMatchObject({ label: 'Against the grain', line: 'You score the less-known shows higher', meter: 1 })
  })

  it('puts a list that loves the big hits at Rides the hype, and one in between at Middle of the road', async () => {
    expect((await load(hypeList((own, lp) => 10 + 15 * lp + own))).hype).toMatchObject({ label: 'Rides the hype', meter: 0 })
    expect((await load(hypeList((own, lp) => 55 + 3 * lp + own))).hype).toMatchObject({ label: 'Middle of the road' })
  })

  it('names the popular hit the user liked least: lowest Gap at 150,000 popularity or more', async () => {
    const list = hypeList((own) => 60 + own)
    list.push(entry(500, 1, { meanScore: 85, popularity: 149_999 }), entry(501, 4, { meanScore: 85, popularity: 150_000 }), entry(502, 5, { meanScore: 85, popularity: 400_000 }))
    expect((await load(list)).hype?.leastLikedHit?.mediaId).toBe(501)
  })

  it('never names a Hentai title as the Least liked hit', async () => {
    const list = hypeList((own) => 60 + own)
    list.push(entry(500, 1, { meanScore: 85, popularity: 300_000, genres: ['Hentai'] }), entry(501, 4, { meanScore: 85, popularity: 300_000 }))
    expect((await load(list)).hype?.leastLikedHit?.mediaId).toBe(501)
  })

  it('has no Least liked hit when nothing is that popular', async () => {
    const list = hypeList((own) => 60 + own).map((e) => ({ ...e, media: { ...e.media, popularity: Math.min(e.media.popularity!, 100_000) } }))
    expect((await load(list)).hype).toMatchObject({ label: expect.any(String), leastLikedHit: null })
  })

  it('is left off under 100 Franchises with a popularity', async () => {
    expect((await load(hypeList((own) => 60 + own, 99))).hype).toBeNull()
    const noPopularity = hypeList((own) => 60 + own, 110).map((e, k) => (k < 15 ? { ...e, media: { ...e.media, popularity: null } } : e))
    expect((await load(noPopularity)).hype).toBeNull()
    expect((await load(hypeList((own) => 60 + own, 100))).hype).not.toBeNull()
  })

  it('is left off when the user’s scores don’t follow AniList’s at all', async () => {
    expect((await load(hypeList((_own, lp) => 50 + ((Math.round(lp * 100) * 37) % 41) - 20))).hype).toBeNull()
  })

  it('is left off on a short list, with the rest of the card still there', async () => {
    const result = await load(enough())
    expect(result).toMatchObject({ hype: null, crew: [] })
  })
})

describe('loadTasteCard: reading AniList', () => {
  it('follows list chunks and favourites pages to the end', async () => {
    const list = enough()
    const { fetch, calls } = fakeFetch(
      listChunk(true, list.slice(0, 10)),
      listChunk(false, list.slice(10)),
      favouritesPage(true, [3]),
      favouritesPage(false, [5]),
    )
    const result = card(await loadTasteCard({ fetch, token: null }, 'zen'))
    expect(result.counted).toHaveLength(20)
    expect(top3Ids(result)).toEqual([3, 5, 20])
    expect(calls).toHaveLength(4)
  })

  it('asks for what the insights read: AniList’s score, popularity, genres, tags, format, source and staff', async () => {
    const { fetch, calls } = fakeFetch(listChunk(false, enough()), favouritesPage(false, []))
    await loadTasteCard({ fetch, token: null }, 'zen')
    for (const field of ['meanScore', 'popularity', 'genres', 'tags { name rank category isAdult', 'format', 'source', 'staff(']) {
      expect(calls[0].body.query).toContain(field)
    }
    expect(calls[1].body.query).toContain('avatar')
  })

  it('reports how many titles it has read, then that it is on to the favourites', async () => {
    const progress: unknown[] = []
    const { fetch } = fakeFetch(listChunk(false, enough()), favouritesPage(false, []))
    await loadTasteCard({ fetch, token: null }, 'zen', (p) => progress.push(p))
    expect(progress).toEqual([
      { step: 'list', titles: 20 },
      { step: 'favourites', titles: 20 },
    ])
  })
})

describe('loadTasteCard: when it cannot make a card', () => {
  async function failure(...responses: Canned[]) {
    const { fetch } = fakeFetch(...responses)
    const loaded = await loadTasteCard({ fetch, token: null }, 'zen')
    if (loaded.ok) throw new Error('expected a failure')
    return loaded.failure
  }

  it('says when there is no such AniList user', async () => {
    const notFound = { status: 404, json: { data: { MediaListCollection: null }, errors: [{ message: 'User not found', status: 404 }] } }
    expect(await failure(notFound)).toEqual({ kind: 'no-such-user' })
  })

  it('says when the list is private', async () => {
    const privateUser = { status: 401, json: { data: { MediaListCollection: null }, errors: [{ message: 'Private User', status: 401 }] } }
    expect(await failure(privateUser)).toEqual({ kind: 'private-list' })
  })

  it('says when AniList is rate-limiting', async () => {
    expect(await failure({ status: 429, json: { errors: [{ message: 'Too Many Requests.', status: 429 }] } })).toMatchObject({ kind: 'rate-limited' })
  })

  it('says when AniList is unreachable', async () => {
    const fetch = (async () => {
      throw new TypeError('Failed to fetch')
    }) as typeof globalThis.fetch
    expect(await loadTasteCard({ fetch, token: null }, 'zen')).toEqual({ ok: false, failure: { kind: 'unreachable' } })
  })

  it('passes on any other AniList error', async () => {
    const broken = { status: 500, json: { data: null, errors: [{ message: 'Internal Server Error', status: 500 }] } }
    expect(await failure(broken)).toEqual({ kind: 'api', message: 'Internal Server Error' })
  })
})

describe('loadTasteCard: a token AniList refuses', () => {
  const refused = { status: 400, json: { data: null, errors: [{ message: 'Invalid token', status: 400 }] } }

  it('loads the list again without the token', async () => {
    const { fetch, calls } = fakeFetch(refused, listChunk(false, enough()), favouritesPage(false, [2]))
    const result = card(await loadTasteCard({ fetch, token: 'old' }, 'zen'))
    expect(top3Ids(result)).toEqual([2, 20, 19])
    expect(new Headers(calls[0].init.headers).get('Authorization')).toBe('Bearer old')
    expect(calls.slice(1).every((c) => !new Headers(c.init.headers).has('Authorization'))).toBe(true)
  })

  it('says the list is private when it can’t be read without the token either', async () => {
    const privateUser = { status: 401, json: { data: { MediaListCollection: null }, errors: [{ message: 'Private User', status: 401 }] } }
    const { fetch } = fakeFetch(refused, privateUser)
    expect(await loadTasteCard({ fetch, token: 'old' }, 'zen')).toEqual({ ok: false, failure: { kind: 'private-list' } })
  })
})

/**
 * A list on a straight line: `count` titles AniList scores 50, 51, … and the user scores `shift` points off it (0-100),
 * so every Gap is about 0 and a title a test adds stands out. Ids from 1000.
 */
const onTheLine = (count: number, shift = 0) =>
  Array.from({ length: count }, (_, i) => entry(1000 + i, (50 + i + shift) / 10, { meanScore: 50 + i }))

const names = (titles: readonly { mediaId: number }[]) => titles.map((title) => title.mediaId)

describe('loadTasteCard: Signature', () => {
  it('is the title furthest above Expectation among the user’s own top quarter', async () => {
    // 101 is further above Expectation but sits low on the user's own scale; 102 is adult and never named.
    const list = [
      ...onTheLine(40),
      entry(100, 8.5, { meanScore: 60 }),
      entry(101, 7.5, { meanScore: 30 }),
      entry(102, 8.9, { meanScore: 45, genres: ['Hentai'] }),
    ]
    expect((await load(list)).style.signature?.mediaId).toBe(100)
  })

  it('is the same for a strict and a generous scorer with the same taste', async () => {
    const strict = [...onTheLine(40, -15), entry(100, 7, { meanScore: 60 }), entry(101, 5.5, { meanScore: 40 })]
    const generous = [...onTheLine(40, 10), entry(100, 9.5, { meanScore: 60 }), entry(101, 8, { meanScore: 40 })]
    expect((await load(strict)).style.signature?.mediaId).toBe(100)
    expect((await load(generous)).style.signature?.mediaId).toBe(100)
  })

  it('is left off when every title in the top quarter is adult', async () => {
    const list = [...enough(), ...Array.from({ length: 7 }, (_, i) => entry(100 + i, 9, { genres: ['Hentai'] }))]
    expect((await load(list)).style.signature).toBeNull()
  })
})

describe('loadTasteCard: Scoring', () => {
  it.each([
    [-15, 'Strict, well below the crowd'],
    [-8, 'A bit stricter than the crowd'],
    [0, 'In line with the crowd'],
    [5, 'A bit kinder than the crowd'],
    [15, 'Generous, well above the crowd'],
  ])('reads %i points against AniList as “%s”', async (shift, words) => {
    expect((await load(onTheLine(30, shift))).style.scoring).toBe(words)
  })
})

describe('loadTasteCard: Decides fast', () => {
  const drop = (mediaId: number, progress: number, episodes: number | null = 12) =>
    entry(mediaId, 0, { status: 'DROPPED', progress, episodes })
  const decides = async (drops: unknown[]) => (await load([...enough(), ...drops])).style.decides

  it('says “Finished everything” when the user has dropped nothing', async () => {
    expect(await decides([])).toEqual({ heading: 'Sees it through', value: 'Finished everything' })
  })

  it('says the user rarely drops a show under 5 drops, not counting shows of 4 episodes or fewer', async () => {
    const drops = [drop(100, 1), drop(101, 2), drop(102, 2), drop(103, 1), drop(104, 1, 4)]
    expect(await decides(drops)).toEqual({ heading: 'Sees it through', value: 'Rarely drops a show' })
  })

  it('gives the episode by which three quarters of the drops happened', async () => {
    const drops = [drop(100, 1), drop(101, 2), drop(102, 0), drop(103, 3), drop(104, 10, null)]
    expect(await decides(drops)).toEqual({ heading: 'Decides fast', value: 'Drops by episode 3' })
  })

  it.each([
    [5, { heading: 'Gives it time', value: 'Drops around episode 5' }],
    [7, { heading: 'Holds on long', value: 'Drops around episode 7' }],
    [10, { heading: 'Holds on long', value: 'Drops after episode 9' }],
  ])('heads it by how long the user holds on (episode %i)', async (episode, words) => {
    expect(await decides([100, 101, 102, 103, 104].map((id) => drop(id, episode)))).toEqual(words)
  })
})

describe('loadTasteCard: Guilty pleasures', () => {
  // AniList scores all of these under 70 and the user scores them among their top quarter. 1 is the Signature; 2 is
  // its sequel; 4 and 5 are one Franchise; 8 is adult; 9 the crowd scores high.
  const guiltyList = () => [
    ...onTheLine(40),
    entry(1, 9.9, { meanScore: 45 }),
    entry(2, 9.8, { meanScore: 50, sequelOf: [1] }),
    entry(3, 9.7, { meanScore: 55 }),
    entry(4, 9.6, { meanScore: 58 }),
    entry(5, 9.6, { meanScore: 56, sequelOf: [4] }),
    entry(6, 9.4, { meanScore: 62 }),
    entry(7, 9.3, { meanScore: 66 }),
    entry(8, 9.9, { meanScore: 44, genres: ['Hentai'] }),
    entry(9, 10, { meanScore: 85 }),
  ]

  it('are at most 3, furthest above Expectation first, one per Franchise, never the Signature or its Franchise', async () => {
    const { style } = await load(guiltyList())
    expect(style.signature?.mediaId).toBe(1)
    expect(names(style.guilty)).toEqual([3, 5, 6])
  })

  it('are none when the crowd likes everything the user loves', async () => {
    expect((await load(onTheLine(40))).style.guilty).toEqual([])
  })
})

describe('loadTasteCard: the Title', () => {
  const drop = (mediaId: number, progress: number) => entry(mediaId, 0, { status: 'DROPPED', progress })
  const titled = async (list: unknown[]) => (await load(list)).title

  it('leads with Scoring when it is strict or generous', async () => {
    expect(await titled(onTheLine(30, -15))).toEqual({ title: 'The Hard-to-Please Watcher', line: 'Few shows earn your top scores.' })
    expect(await titled(onTheLine(30, 15))).toEqual({ title: 'The Big-Hearted Watcher', line: 'You give shows the benefit of the doubt.' })
  })

  it('then with how soon the user drops', async () => {
    expect((await titled(onTheLine(30))).title).toBe('The Never-Quit Watcher')
    const quick = [...onTheLine(30), ...[100, 101, 102, 103, 104].map((id) => drop(id, 2))]
    expect(await titled(quick)).toEqual({ title: 'The Quick-Draw Watcher', line: 'You know in a few episodes.' })
  })

  it('takes its noun from what the card found, here Best fit', async () => {
    const movies = Array.from({ length: 10 }, (_, i) => entry(100 + i, (60 + i * 2 + 15) / 10, { meanScore: 60 + i * 2, format: 'MOVIE' }))
    const { title, bestFit } = await load([...onTheLine(40), ...movies])
    expect(bestFit?.groups[0].value).toBe('MOVIE')
    expect(title).toEqual({ title: 'The Never-Quit Big-Screen Buff', line: 'You see almost everything through; movies bring out your best scores.' })
  })

  it('leans on a tag that stands out only at the Title’s looser bar when no box found anything', async () => {
    // Gaps of ±6 around the line, and ten Mecha shows a little above it: not clear enough for a chip.
    const noisy = Array.from({ length: 40 }, (_, i) => entry(1000 + i, (50 + i + (i % 2 ? 6 : -6)) / 10, { meanScore: 50 + i }))
    const mecha = Array.from({ length: 10 }, (_, i) => entry(100 + i, (55 + i * 3 + 4) / 10, { meanScore: 55 + i * 3, tags: ['Mecha'] }))
    const { title, taste, bestFit } = await load([...noisy, ...mecha])
    expect({ taste, bestFit }).toEqual({ taste: null, bestFit: null })
    expect(title.title).toBe('The Never-Quit Mecha Pilot')
  })

  it('falls back to The Steady Watcher when nothing stands out', async () => {
    const steady = [...onTheLine(30), ...[100, 101, 102, 103, 104].map((id) => drop(id, 5))]
    expect(await titled(steady)).toEqual({
      title: 'The Steady Watcher',
      line: 'Your scores follow the crowd’s, and no kind of show stands out.',
    })
  })
})
