// The Taste Card page's view: from the URL query, the AniDuel! login (if any) and the load, which name to look up, what
// the search page says, and what the card shows. Pure: the page renders it and does what it says.
import { pluralWord } from '../../ui/meta.ts'
import type { OwnName } from '../../anilyze/login.ts'
import {
  failureMessage,
  headerLinks,
  progressLine,
  userOf,
  type FailureMessage,
  type HeaderLink,
  type LoadState,
} from '../../anilyze/ui/toolView.ts'
import type { CrewPick, CrewRole } from '../crew.ts'
import type { Hype } from '../hype.ts'
import type { TasteCard, TasteCardLoad } from '../loadTasteCard.ts'
import { SCORE_MORE_UNDER } from '../numbers.ts'
import type { TasteTitle } from '../types.ts'
import { TASTE_CARD } from '../tool.ts'

export type TasteViewInput = {
  /** `location.search`: `?user=<name>` is the share link. */
  search: string
  own: OwnName
  load: LoadState<TasteCardLoad>
}

/** A title shown on the card: its name, its cover, or its name on its colour where there is no cover. */
export type ShownTitle = { name: string; cover: string | null; coverColor: string | null; siteUrl: string }

/** One of the Top 3 on the card: its pin (1 to 3) and the title. */
export type CardTop = { pin: number } & ShownTitle

/** The card's three boxes, in their order: Taste beyond expectation full width, then the other two side by side. */
export type BoxName = 'taste' | 'crew' | 'hype'

/** Taste beyond expectation's chips, by name: above Expectation (solid) and below it (dashed). */
export type CardChips = { above: string[]; below: string[] }

/** One person in Favourite crew: face (if AniList has one), name, AniList page and the role they're there for. */
export type CrewMember = { name: string; image: string | null; siteUrl: string; role: CrewRole }

/** Versus the hype as drawn: the band's label and line, the meter (0 = Follows the crowd, 1 = Own taste), the hit. */
export type HypeMeter = { label: string; line: string; meter: number; leastLikedHit: ShownTitle | null }

/** A box on the card: its header and the thin line under it (#106), and what it found, by box. */
export type CardBox = { name: BoxName; heading: string; line: string; chips?: CardChips; crew?: CrewMember[]; hype?: HypeMeter }

/** One item of the Style panel: its heading, the thin line saying what it measures, and its value once worked out. */
export type StyleItem = { heading: string; line: string; value: string | null }

/** What the 1080x1350 card shows. A box or Style item left out of these lists is off the card, and the rest close up. */
export type CardModel = {
  userName: string
  avatar: string | null
  /** The Title, and the thin sentence saying what it means (none for the fallback). */
  title: string
  titleLine: string | null
  top3: CardTop[]
  boxes: CardBox[]
  style: StyleItem[]
}

export type TasteScreen =
  /** The big search: before a card, or with the reason a name couldn't be read. */
  | { kind: 'search'; error: FailureMessage | null }
  | { kind: 'loading'; userName: string; progress: string }
  /** `scoreMore`: the line beside the card inviting a short list to score more, or null. */
  | { kind: 'card'; card: CardModel; scoreMore: string | null }

export type TasteView = {
  /** A name to load now: a shared `?user=` link before anything has loaded. */
  loadNow: string | null
  /** The name the field holds: the `?user=` one, else the logged-in user's own. */
  formName: string
  screen: TasteScreen
  /** The header's links to Top Studios and Top Directors, for the `?user=` looked up. */
  crossLinks: HeaderLink[]
}

const BOXES: readonly CardBox[] = [
  { name: 'taste', heading: 'Taste beyond expectation', line: 'Tags you rate higher or lower than AniList’s average' },
  { name: 'crew', heading: 'Favourite crew', line: 'The people behind the shows you rate highest' },
  { name: 'hype', heading: 'Versus the hype', line: 'How much a show’s popularity moves your score' },
]

const STYLE: readonly Omit<StyleItem, 'value'>[] = [
  { heading: 'Signature', line: 'The show you rate furthest above AniList’s average' },
  { heading: 'Scoring', line: 'How your scores compare with other AniList users' },
  { heading: 'Decides fast', line: 'How soon you drop a show that isn’t working for you' },
  { heading: 'Guilty pleasures', line: 'Shows most people rate low that you love' },
  { heading: 'Best fit', line: 'Kinds of show that suit you best' },
]

export function tasteView({ search, own, load }: TasteViewInput): TasteView {
  const shared = userOf(search)
  const formName = shared ?? (own.kind === 'known' ? own.name : '')
  return { loadNow: load.kind === 'idle' ? shared : null, formName, screen: screenOf(load, own), crossLinks: headerLinks(TASTE_CARD.crossLinks, search) }
}

function screenOf(load: LoadState<TasteCardLoad>, own: OwnName): TasteScreen {
  switch (load.kind) {
    case 'idle':
      return { kind: 'search', error: null }
    case 'loading':
      return { kind: 'loading', userName: load.userName, progress: progressLine(load.progress) }
    case 'loaded': {
      const { userName, loaded } = load
      if (!loaded.ok) return { kind: 'search', error: failureMessage(loaded.failure, userName, own, TASTE_CARD.needs) }
      return { kind: 'card', card: cardOf(loaded.result), scoreMore: scoreMoreLine(loaded.result.scoredCount) }
    }
  }
}

/** Guilty pleasures' words when none qualify on a list big enough to have expected some. */
export const NO_GUILTY = 'None: you skip what the crowd skips'

/** A title's name on the card: its English name where AniList has one. */
const nameOf = (title: TasteTitle) => title.title.english ?? title.title.romaji

/** A title as the card shows it. */
const shownOf = (title: TasteTitle): ShownTitle => ({ name: nameOf(title), cover: title.coverUrl, coverColor: title.coverColor, siteUrl: title.siteUrl })

const memberOf = ({ name, image, siteUrl, role }: CrewPick): CrewMember => ({ name, image, siteUrl, role })

const meterOf = ({ label, line, meter, leastLikedHit }: Hype): HypeMeter => ({
  label,
  line,
  meter,
  leastLikedHit: leastLikedHit && shownOf(leastLikedHit),
})

/**
 * The card: the header with its Title, the Top 3, the three boxes when each found something (Taste beyond expectation
 * from #109, Favourite crew and Versus the hype from #110), and the Style section. A box or Style item with no result
 * is left off.
 */
export function cardOf(card: TasteCard): CardModel {
  return {
    userName: card.userName,
    avatar: card.avatar,
    title: card.title.title,
    titleLine: card.title.line,
    top3: card.top3.map((title, i) => ({ pin: i + 1, ...shownOf(title) })),
    boxes: BOXES.flatMap((box): CardBox[] => {
      switch (box.name) {
        case 'taste':
          if (!card.taste) return []
          return [{ ...box, chips: { above: card.taste.above.map((chip) => chip.name), below: card.taste.below.map((chip) => chip.name) } }]
        case 'crew':
          return card.crew.length ? [{ ...box, crew: card.crew.map(memberOf) }] : []
        case 'hype':
          return card.hype ? [{ ...box, hype: meterOf(card.hype) }] : []
      }
    }),
    style: styleItems(card),
  }
}

function styleItems({ style, counted, bestFit: fit }: TasteCard): StyleItem[] {
  const [signature, scoring, decides, guilty, bestFit] = STYLE
  const guiltyValue = style.guilty.length ? style.guilty.map(nameOf).join(' · ') : counted.length >= SCORE_MORE_UNDER ? NO_GUILTY : null
  const items: (StyleItem | null)[] = [
    style.signature && { ...signature, value: nameOf(style.signature) },
    { ...scoring, value: style.scoring },
    { ...decides, heading: style.decides.heading, value: style.decides.value },
    guiltyValue === null ? null : { ...guilty, value: guiltyValue },
    fit && { ...bestFit, value: fit.words },
  ]
  return items.filter((item): item is StyleItem => item !== null)
}

/** Under SCORE_MORE_UNDER scored titles, the card reads only so much (#106): the line says how many more would help. */
export function scoreMoreLine(scoredCount: number): string | null {
  if (scoredCount >= SCORE_MORE_UNDER) return null
  const more = SCORE_MORE_UNDER - scoredCount
  return `Score ${more} more ${pluralWord(more, 'show')} on AniList for a sharper card.`
}
