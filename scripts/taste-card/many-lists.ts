// The many-lists check for the Taste Card's boxes (#106), run on the TypeScript load function itself: the owner's list,
// lists of people they follow and near-random public lists. Usage:
//   node scripts/taste-card/many-lists.ts <owner> [followed=10] [random=10] [seed=109]
// Prints one line per list (labels only, no user names) with what each box shows, then how often each chip came up.
// Reads public lists without a login; AniList allows about 30 requests a minute, so a run takes a few minutes.
import { loadTasteCard, type TasteCard } from '../../src/taste/loadTasteCard.ts'

const [owner, followedArg = '10', randomArg = '10', seedArg = '109'] = process.argv.slice(2)
if (!owner) {
  console.error('Usage: node scripts/taste-card/many-lists.ts <owner> [followed] [random] [seed]')
  process.exit(1)
}
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
let seed = Number(seedArg)
const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)

async function graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  for (;;) {
    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
    })
    if (res.status === 429) {
      await sleep(61_000)
      continue
    }
    const json = (await res.json()) as { data: T }
    return json.data
  }
}

type Person = { name: string; statistics: { anime: { count: number } } }

async function followed(name: string, count: number): Promise<string[]> {
  const { User } = await graphql<{ User: { id: number } }>('query($n:String){User(name:$n){id}}', { n: name })
  const people: Person[] = []
  for (let page = 1; page <= 4; page++) {
    const data = await graphql<{ Page: { following: Person[]; pageInfo: { hasNextPage: boolean } } }>(
      'query($id:Int!,$p:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage} following(userId:$id){name statistics{anime{count}}}}}',
      { id: User.id, p: page },
    )
    people.push(...data.Page.following)
    if (!data.Page.pageInfo.hasNextPage) break
  }
  const big = people.filter((p) => p.statistics.anime.count >= 50).map((p) => p.name)
  return big.sort(() => random() - 0.5).slice(0, count)
}

async function nearRandom(count: number, minAnime: number): Promise<string[]> {
  const names: string[] = []
  const letters = 'abcdefghijklmnopqrstuvwxyz'
  while (names.length < count) {
    const q = Array.from({ length: 3 }, () => letters[Math.floor(random() * 26)]).join('')
    const data = await graphql<{ Page: { users: Person[] } }>(
      'query($q:String){Page(perPage:50){users(search:$q){name statistics{anime{count}}}}}',
      { q },
    )
    const pool = data.Page.users.filter((u) => u.statistics.anime.count >= minAnime && !names.includes(u.name))
    if (pool.length) names.push(pool[Math.floor(random() * pool.length)].name)
  }
  return names
}

function describe(card: TasteCard): string {
  const taste = card.taste
    ? `above ${card.taste.above.map((c) => c.name).join(', ') || '-'}; below ${card.taste.below.map((c) => c.name).join(', ') || '-'}`
    : 'left off'
  return `${card.counted.length} counted, ${card.expectation?.franchises ?? 0} Franchises. Taste: ${taste}. Best fit: ${card.bestFit?.words ?? 'left off'}`
}

const lists: Array<[string, string]> = [['owner', owner]]
;(await followed(owner, Number(followedArg))).forEach((name, i) => lists.push([`F${i + 1}`, name]))
;(await nearRandom(Number(randomArg), 300)).forEach((name, i) => lists.push([`R${i + 1}`, name]))

const counts = new Map<string, number>()
const bump = (key: string) => counts.set(key, (counts.get(key) ?? 0) + 1)
for (const [label, name] of lists) {
  for (;;) {
    const loaded = await loadTasteCard({ fetch, token: null }, name)
    if (!loaded.ok && loaded.failure.kind === 'rate-limited') {
      await sleep(61_000)
      continue
    }
    if (!loaded.ok) console.log(`- **${label}**: no card (${loaded.failure.kind})`)
    else {
      console.log(`- **${label}**: ${describe(loaded.result)}`)
      for (const c of loaded.result.taste?.above ?? []) bump(`above ${c.name}`)
      for (const c of loaded.result.taste?.below ?? []) bump(`below ${c.name}`)
      bump(`best fit ${loaded.result.bestFit?.words ?? 'left off'}`)
      bump(`taste ${loaded.result.taste ? 'shown' : 'left off'}`)
    }
    break
  }
}
console.log('\nMost common:')
for (const [key, n] of [...counts].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`- ${key}: ${n}`)
