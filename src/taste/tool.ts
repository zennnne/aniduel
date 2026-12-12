// Taste Card as an AniLyze page: its wording, its header's links to the ranking tools, and what it needs scored.
import { CROSS_LINKS } from '../anilyze/tool.ts'
import type { ScoredNeeds } from '../anilyze/ui/toolView.ts'
import { MIN_COUNTED } from './numbers.ts'

export const TASTE_CARD = {
  name: 'Taste Card',
  /** The search page's line before a lookup. */
  intro: 'Type an AniList username to make their Taste Card: their Top 3 and what makes their taste their own, on one card.',
  /** The search page's line while a list loads. */
  reading: "Reading every title's tags, staff and AniList score. A long list takes a while: about 3 seconds per 500 titles.",
  crossLinks: [CROSS_LINKS.studios, CROSS_LINKS.directors],
  needs: { name: 'Taste Card', min: MIN_COUNTED, purpose: 'read a taste' } satisfies ScoredNeeds,
} as const
