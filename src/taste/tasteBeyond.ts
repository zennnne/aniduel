// The Taste Card's Gap-by-kind insights (#109): the Taste beyond expectation box (genres and tags the user scores above
// or below their Expectation) and the Best fit Style line (the formats and sources that suit them). Numbers, blocklist
// and always-below list from #107's research (docs/research/taste-card.md §4 and §7).
import { groupsBy, type Expectation, type GapTitle, type GroupStat } from './expectation.ts'
import type { TasteTag } from './types.ts'

/** A tag counts on a title from this rank up, when it isn't a spoiler. */
export const TAG_RANK = 60
/** Franchises a genre, tag, format or source needs, and how clearly it must stand out, to reach the card. */
export const GROUP_MIN_FRANCHISES = 8
export const GROUP_MIN_Z = 2.5
/**
 * The Taste box's own, looser bar: the owner found too many cards with an empty or thin box at GROUP_MIN_FRANCHISES and
 * GROUP_MIN_Z. On the 19-list check this left 1 box empty (was 4) and 3 with two chips or fewer (was 7).
 */
export const TASTE_MIN_FRANCHISES = 6
export const TASTE_MIN_Z = 2
/** Chips on each side of the Taste box. */
export const CHIPS_PER_SIDE = 3

/**
 * Never on a card, either side (#107 §4), besides every adult tag and the Sexual Content category: sensitive tags, tags
 * that aren't about the show's content, the Cast-Main Cast tags about who is on screen, and the genre Hentai.
 */
export const BLOCKED = new Set([
  'Rape', 'Sexual Abuse', 'Child Abuse', 'Domestic Abuse', 'Suicide', 'Self-Harm', 'Incest', 'Torture', 'Drugs',
  'Prostitution', 'Nudity', 'Ero Guro', 'Slavery', 'Terrorism', 'Genocide', 'Cannibalism',
  'Advertisement', 'No Dialogue', 'Graduation Project', 'Mixed Media', 'Vertical Video', 'Puppetry', 'Stop Motion',
  'Flash', 'Rotoscoping', 'Achromatic', 'Full CGI', 'CGI', 'POV', 'Non-fiction', 'Anthology', '4-koma',
  'Female Protagonist', 'Male Protagonist', 'Primarily Female Cast', 'Primarily Male Cast', 'Primarily Teen Cast',
  'Primarily Adult Cast', 'Primarily Child Cast',
  'Hentai',
])

/** Below Expectation on most tested lists, so they say nothing about one user: off the below side only (#107 §4). */
export const ALWAYS_BELOW = new Set([
  'Female Harem', 'Medieval', 'Anti-Hero', 'Magic', 'Death Game', 'Shounen', 'Isekai', 'Cohabitation', 'Maids', 'Steampunk',
])

/** A genre or tag on the Taste box, with its numbers (which the card never shows). */
export type TasteChip = { kind: 'genre' | 'tag'; name: string } & GroupStat

/** Up to three chips each side, clearest first by mean Gap among those that pass; an empty side is empty. */
export type TasteBox = { above: TasteChip[]; below: TasteChip[] }

const isBlocked = (tag: TasteTag) => tag.isAdult || tag.category === 'Sexual Content' || BLOCKED.has(tag.name)

/** The genres and tags a title counts for on the Taste box (and in Taste Match's profile, #113), as `genre:Name` and `tag:Name`. */
export function tasteKeys({ title }: GapTitle): string[] {
  const genres = title.genres.filter((genre) => !BLOCKED.has(genre)).map((genre) => `genre:${genre}`)
  const tags = title.tags
    .filter((tag) => tag.rank >= TAG_RANK && !tag.isMediaSpoiler && !tag.isGeneralSpoiler && !isBlocked(tag))
    .map((tag) => `tag:${tag.name}`)
  return [...genres, ...tags]
}

const passes = (stat: GroupStat) => stat.franchises >= TASTE_MIN_FRANCHISES && Math.abs(stat.z) >= TASTE_MIN_Z

/**
 * Taste beyond expectation: the genres and tags whose titles the user scores above (or below) their Expectation, on at
 * least TASTE_MIN_FRANCHISES Franchises and z of at least TASTE_MIN_Z. Ranked by mean Gap among those that pass: ranking by z put
 * the broadest tags first (#107 §4). Null, and the box is left off, when nothing passes on either side.
 */
export function tasteBeyond(expectation: Expectation): TasteBox | null {
  const chips: TasteChip[] = []
  for (const [key, stat] of groupsBy(expectation, tasteKeys)) {
    if (!passes(stat)) continue
    const [kind, name] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)]
    chips.push({ kind: kind as TasteChip['kind'], name, ...stat })
  }
  const above = chips.filter((chip) => chip.z > 0).sort((a, b) => b.gap - a.gap).slice(0, CHIPS_PER_SIDE)
  const below = chips
    .filter((chip) => chip.z < 0 && !ALWAYS_BELOW.has(chip.name))
    .sort((a, b) => a.gap - b.gap)
    .slice(0, CHIPS_PER_SIDE)
  return above.length || below.length ? { above, below } : null
}

/** How clearly a genre or tag must stand out for the Title alone to lean on it, never shown (#107). */
export const TITLE_LEAN_Z = 1.5

/**
 * The genres and tags above the user's Expectation at the Title's looser bar: on at least GROUP_MIN_FRANCHISES
 * Franchises with z at least TITLE_LEAN_Z, blocked ones out. Only the Title reads these, when no box found anything.
 */
export function leanTags(expectation: Expectation): TasteChip[] {
  const lean: TasteChip[] = []
  for (const [key, stat] of groupsBy(expectation, tasteKeys)) {
    if (stat.franchises < GROUP_MIN_FRANCHISES || stat.z < TITLE_LEAN_Z) continue
    const [kind, name] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)]
    lean.push({ kind: kind as TasteChip['kind'], name, ...stat })
  }
  return lean
}

/** The formats Best fit weighs, in plain words; Specials, music videos and commercials don't count. */
export const FORMAT_WORDS: Readonly<Record<string, string>> = {
  TV: 'TV series',
  TV_SHORT: 'Short episodes',
  MOVIE: 'Movies',
  OVA: 'OVAs',
  ONA: 'Web series',
}

/** The sources Best fit weighs (for titles in one of those formats), in plain words. */
export const SOURCE_WORDS: Readonly<Record<string, string>> = {
  ORIGINAL: 'Originals',
  MANGA: 'Manga adaptations',
  LIGHT_NOVEL: 'Light novel adaptations',
  WEB_NOVEL: 'Web novel adaptations',
  VISUAL_NOVEL: 'Visual novel adaptations',
  VIDEO_GAME: 'Game adaptations',
  NOVEL: 'Novel adaptations',
}

/** One format or source that suits the user, as AniList names it (`MOVIE`, `ORIGINAL`), in plain words, with its numbers. */
export type FitGroup = { kind: 'format' | 'source'; value: string; words: string } & GroupStat

/** Best fit: the one or two kinds of show that clearly suit the user best, clearest first, and the line that names them. */
export type BestFit = { groups: FitGroup[]; words: string }

function fitKeys({ title }: GapTitle): string[] {
  if (!title.format || !(title.format in FORMAT_WORDS)) return []
  const keys = [`format:${title.format}`]
  if (title.source && title.source in SOURCE_WORDS) keys.push(`source:${title.source}`)
  return keys
}

/** "Movies & originals": the first in its own capitals, the second in lower case unless it starts with an acronym. */
function joinWords(words: readonly string[]): string {
  return words.map((word, i) => (i > 0 && /^[A-Z][a-z]/.test(word) ? word.charAt(0).toLowerCase() + word.slice(1) : word)).join(' & ')
}

/**
 * Best fit: the formats and sources whose titles sit above the user's Expectation on at least GROUP_MIN_FRANCHISES
 * Franchises and clear of chance, the clearest one or two by z. No "skips" side. Null, and the line is left off, when
 * none stands out (most lists, #107 §7).
 */
export function bestFit(expectation: Expectation): BestFit | null {
  const groups: FitGroup[] = []
  for (const [key, stat] of groupsBy(expectation, fitKeys)) {
    if (stat.franchises < GROUP_MIN_FRANCHISES || stat.z < GROUP_MIN_Z) continue
    const [kind, value] = key.split(':') as [FitGroup['kind'], string]
    groups.push({ kind, value, words: (kind === 'format' ? FORMAT_WORDS : SOURCE_WORDS)[value], ...stat })
  }
  const best = groups.sort((a, b) => b.z - a.z).slice(0, 2)
  return best.length ? { groups: best, words: joinWords(best.map((group) => group.words)) } : null
}
