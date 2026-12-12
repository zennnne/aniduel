// The AniLyze hub's view (ADR 0016, look picked in #99): from the AniDuel! login and what the visitor typed, what the
// one username field holds, the line under it, and a card per tool that opens it with that name. Pure: the page
// renders it. The hub fetches nothing for the tools.
// The tools' own wording only: their tool.ts files hold no code beyond it, so nothing else of a tool (nor the fake
// AniList) comes into the hub.
import { TOP_DIRECTORS } from '../directors/tool.ts'
import { toolLink } from '../sitePages.ts'
import { TOP_STUDIOS } from '../studios/tool.ts'
import { TASTE_CARD } from '../taste/tool.ts'
import type { OwnName } from './login.ts'
import type { Tool, ToolName } from './tool.ts'

export type HubViewInput = {
  own: OwnName
  /** What the visitor typed; null until they type, so the field shows their own name once the login is known. */
  typed: string | null
}

/** The line under the field. */
export type HubLogin =
  | { kind: 'checking'; keepingTyped: boolean }
  | { kind: 'logged-in'; name: string; ownNameInField: boolean }
  | { kind: 'logged-out' }

export type HubCard = {
  tool: ToolName
  icon: string
  name: string
  /** The card's question, its one stressed word apart: "Which <em>studios</em> does Fake Zen really love?". */
  question: { lead: string; em: string; rest: string }
  blurb: string
  button: string
  href: string
}

export type HubView = { field: string; login: HubLogin; cards: HubCard[] }

/** Whose list the field names: nobody yet, the user's own, or someone else's. */
type Whose = { kind: 'blank' } | { kind: 'own' } | { kind: 'other'; name: string }

type HubEntry = Pick<HubCard, 'tool' | 'icon' | 'name' | 'blurb'> & {
  question: (whose: Whose) => HubCard['question']
  /** The button with a name in the field ("Show my top studios →"); with none it just opens the page. */
  button: (whose: Exclude<Whose, { kind: 'blank' }>) => string
}

function ranking(tool: 'studios' | 'directors', icon: string, words: Tool['words'], blurb: string): HubEntry {
  return {
    tool,
    icon,
    name: words.name,
    blurb,
    question: (whose) => ({
      lead: 'Which ',
      em: words.many,
      rest: ` ${whose.kind === 'blank' ? 'does this fan' : whose.kind === 'own' ? 'do you' : `does ${whose.name}`} really love?`,
    }),
    button: (whose) => `Show ${whose.kind === 'own' ? 'my' : `${whose.name}’s`} top ${words.many} →`,
  }
}

/** The pages that exist, in the hub's order (no "coming soon"), each card's name and words from the page's own. */
const TOOLS: readonly HubEntry[] = [
  ranking('studios', '🏢', TOP_STUDIOS.words, 'Ranked from scores, drops, rewatches and favourites.'),
  ranking('directors', '🎬', TOP_DIRECTORS.words, `Same rules as ${TOP_STUDIOS.words.name}, for the people who directed them.`),
  {
    tool: 'taste',
    icon: '🎴',
    name: TASTE_CARD.name,
    blurb: 'Their Top 3 and what makes their taste their own, on one card to share.',
    question: (whose) => ({
      lead: `What’s ${whose.kind === 'blank' ? 'this fan’s' : whose.kind === 'own' ? 'your' : `${whose.name}’s`} `,
      em: 'taste',
      rest: ', on one card?',
    }),
    button: (whose) => `Make ${whose.kind === 'own' ? 'my' : `${whose.name}’s`} ${TASTE_CARD.name} →`,
  },
]

export function hubView({ own, typed }: HubViewInput): HubView {
  const field = typed ?? (own.kind === 'known' ? own.name : '')
  const name = field.trim()
  const ownNameInField = own.kind === 'known' && name.toLowerCase() === own.name.toLowerCase()
  const login: HubLogin =
    own.kind === 'checking'
      ? { kind: 'checking', keepingTyped: typed !== null }
      : own.kind === 'known'
        ? { kind: 'logged-in', name: own.name, ownNameInField }
        : { kind: 'logged-out' }
  const whose: Whose = !name ? { kind: 'blank' } : ownNameInField ? { kind: 'own' } : { kind: 'other', name }
  const cards = TOOLS.map(({ tool, icon, name: toolName, blurb, question, button }): HubCard => ({
    tool,
    icon,
    name: toolName,
    question: question(whose),
    blurb,
    button: whose.kind === 'blank' ? `Open ${toolName} →` : button(whose),
    href: toolLink(tool, name),
  }))
  return { field, login, cards }
}
