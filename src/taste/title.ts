// The card's Title and the thin sentence under it (#106 Word bank, rules from #107): "The" + a lead word + a noun, each
// with a half-sentence. Fixed rules over the card's own findings, so the same list always gets the same Title.
import { FALLBACK_TITLE } from './numbers.ts'
import type { DecidesHeading, ScoringBand } from './style.ts'

/** Versus the hype's label; only the far ends of the meter give a lead word. */
export type HypeLabel = 'Against the grain' | 'Hype-proof' | 'Middle of the road' | 'Follows the crowd' | 'Rides the hype'

/** The parts of the card the Title reads. A box left off the card is null or empty. */
export type TitleParts = {
  hype: HypeLabel | null
  scoring: ScoringBand
  decides: DecidesHeading
  /** Favourite crew as shown, each with their role and z. */
  crew: readonly { kind: CrewKind; z: number }[]
  /** Taste beyond expectation's chips above Expectation: tag or genre name and z. */
  above: readonly { name: string; z: number }[]
  /** Best fit's first group (a format or a source key such as MOVIE or MANGA) and its z. */
  fit: { key: string; z: number } | null
  /** Tags and genres above Expectation at the Title's looser bar, never shown: name, mean Gap and z. */
  lean: readonly { name: string; mean: number; z: number }[]
}

export type CrewKind = 'director' | 'music' | 'writer'

export type CardTitle = { title: string; line: string | null }

type Words = readonly [word: string, half: string]

const LEAD: Partial<Record<HypeLabel, Words>> = {
  'Hype-proof': ['Hype-Proof', 'hype doesn’t sway your scores'],
  'Against the grain': ['Against-the-Grain', 'you rate the less-known ones higher'],
  'Rides the hype': ['Crowd-Riding', 'you enjoy what everyone’s watching'],
}

const CREW_NOUN: Record<CrewKind, Words> = {
  director: ['Auteur Chaser', 'the directors you trust do'],
  music: ['Soundtrack Devotee', 'the music leads you'],
  writer: ['Story Loyalist', 'the writers you trust do'],
}

const FIT_NOUN: Record<string, Words> = {
  MOVIE: ['Big-Screen Buff', 'movies bring out your best scores'],
  ORIGINAL: ['Original Seeker', 'original stories win you over'],
  ONA: ['Snack Watcher', 'short web series suit you'],
  TV_SHORT: ['Snack Watcher', 'short episodes suit you'],
  LIGHT_NOVEL: ['Light Novel Loyalist', 'light novel adaptations suit you'],
  VISUAL_NOVEL: ['Visual Novel Veteran', 'visual novel adaptations suit you'],
  MANGA: ['Manga Purist', 'manga adaptations suit you'],
}

/** Tag and genre families for the noun, in order: a tag in two families takes the first. */
const FAMILIES: readonly (readonly [string, string, readonly string[]])[] = [
  ['Comfy Soul', 'the cosy, gentle ones win you over', ['Iyashikei', 'Cute Girls Doing Cute Things', 'Rural', 'Slice of Life', 'Animals', 'Outdoor Activities', 'Coastal', 'Camping', 'Food', 'Travel', 'School Club', 'Anthropomorphism', 'Agriculture']],
  ['Hopeless Romantic', 'love stories land with you', ['Yuri', 'Romance', 'Shoujo', 'LGBTQ+ Themes', "Boys' Love", 'Josei']],
  ['Oddity Collector', 'the strange ones win you over', ['Denpa', 'Surreal Comedy', 'Avant Garde', 'Meta', 'Episodic', 'Absurdist Humor']],
  ['Mind-Game Addict', 'a twist gets you every time', ['Psychological', 'Mystery', 'Thriller', 'Mind Games', 'Detective', 'Crime']],
  ['Deep Thinker', 'the shows with big ideas score big', ['Philosophy', 'Economics', 'Politics', 'Religion', 'Existentialism']],
  ['History Buff', 'the past pulls you in', ['Historical', 'Foreign', 'War', 'Samurai', 'Military', 'Mythology']],
  ['Found-Family Softie', 'stories about family hit home', ['Found Family', 'Family Life', 'Orphan', 'Teacher', 'Coming of Age']],
  ['Tearjerker Seeker', 'the sad ones hit hardest', ['Tragedy', 'Drama']],
  ['Laugh Hunter', 'the funny ones score big', ['Comedy', 'Parody', 'Gag Humor', 'Satire']],
  ['Battle Junkie', 'a good fight wins you over', ['Action', 'Shounen', 'Martial Arts', 'Super Power', 'Ninja', 'Swordplay']],
  ['Saturday-Morning Kid', 'the shows made for kids still land with you', ['Kids', 'Kaiju', 'Henshin', 'Superhero', 'Tokusatsu']],
  ['Mecha Pilot', 'big robots win you over', ['Mecha', 'Robots', 'Real Robot', 'Super Robot']],
  ['Future Dreamer', 'far futures pull you in', ['Sci-Fi', 'Space', 'Cyberpunk', 'Artificial Intelligence', 'Post-Apocalyptic', 'Dystopian', 'Time Manipulation']],
  ['Underdog Cheerer', 'a sports story lifts you', ['Sports', 'Team Sports']],
  ['World Wanderer', 'other worlds pull you in', ['Fantasy', 'Isekai', 'Magic', 'Lost Civilization', 'Adventure', 'Urban Fantasy']],
  ['Dread Seeker', 'the scary ones score big', ['Horror', 'Gore', 'Body Horror', 'Survival']],
  ['Stage Lover', 'music and the stage move you', ['Music', 'Idol']],
  ['Grown-Up Viewer', 'stories about adult life land with you', ['Seinen', 'Work', 'Primarily Adult Cast']],
]

const EXPLORER: Words = ['Taste Explorer', 'you like what you like']

const familyOf = (tag: string): Words | null => {
  const found = FAMILIES.find(([, , tags]) => tags.includes(tag))
  return found ? [found[0], found[1]] : null
}

/** The first of `items` (strongest first) that belongs to a family, with its z; else Taste Explorer on the first. */
function firstFamily(items: readonly { name: string; z: number }[]): { z: number; words: Words } | null {
  for (const item of items) {
    const words = familyOf(item.name)
    if (words) return { z: item.z, words }
  }
  return items.length ? { z: items[0].z, words: EXPLORER } : null
}

function leadOf({ hype, scoring, decides }: TitleParts): Words {
  const lead = hype && LEAD[hype]
  if (lead) return lead
  if (scoring === 'Strict, well below the crowd') return ['Hard-to-Please', 'few shows earn your top scores']
  if (scoring === 'Generous, well above the crowd') return ['Big-Hearted', 'you give shows the benefit of the doubt']
  if (decides === 'Decides fast') return ['Quick-Draw', 'you know in a few episodes']
  if (decides === 'Sees it through') return ['Never-Quit', 'you see almost everything through']
  return ['Steady', '']
}

/** The noun from the clearest (largest z) of Favourite crew, Taste beyond expectation and Best fit. */
function nounOf({ crew, above, fit, lean }: TitleParts): Words | null {
  const candidates: { z: number; words: Words }[] = []
  if (crew.length) {
    const count = (kind: CrewKind) => crew.filter((c) => c.kind === kind).length
    const kind = crew.map((c) => c.kind).reduce((a, b) => (count(b) > count(a) ? b : a))
    candidates.push({ z: Math.max(...crew.map((c) => c.z)), words: CREW_NOUN[kind] })
  }
  const taste = firstFamily([...above].sort((a, b) => b.z - a.z))
  if (taste) candidates.push(taste)
  if (fit && FIT_NOUN[fit.key]) candidates.push({ z: fit.z, words: FIT_NOUN[fit.key] })
  if (!candidates.length) {
    const leaning = firstFamily([...lean].sort((a, b) => b.mean - a.mean))
    if (leaning) candidates.push(leaning)
  }
  return candidates.reduce<{ z: number; words: Words } | null>((best, c) => (!best || c.z > best.z ? c : best), null)?.words ?? null
}

export function titleOf(parts: TitleParts): CardTitle {
  const [lead, leadHalf] = leadOf(parts)
  const noun = nounOf(parts)
  if (lead === 'Steady' && !noun) {
    return { title: FALLBACK_TITLE, line: 'Your scores follow the crowd’s, and no kind of show stands out.' }
  }
  const [nounWord, nounHalf] = noun ?? ['Watcher', '']
  const sentence = [leadHalf, nounHalf].filter(Boolean).join('; ')
  return {
    title: `The ${lead} ${nounWord}`,
    line: sentence ? `${sentence[0].toUpperCase()}${sentence.slice(1)}.` : null,
  }
}
