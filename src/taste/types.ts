// What Taste Card reads about one title on a user's list, beyond what every AniLyze tool reads (#106): AniList's own
// view of it (its community score and popularity), what kind of show it is (genres, tags, format, source) and who made
// it (staff with their roles). Kept free of GraphQL details.
import type { ListTitle, ToolSession } from '../anilyze/types.ts'

export type TasteSession = ToolSession

/** A tag on a title as AniList tags it; `rank` is how strongly it applies, 0 to 100. */
export type TasteTag = {
  name: string
  rank: number
  category: string | null
  isAdult: boolean
  /** Spoils this title (AniList's isMediaSpoiler) or the story in general (isGeneralSpoiler). */
  isMediaSpoiler: boolean
  isGeneralSpoiler: boolean
}

/** One staff credit, as AniList writes the role: "Director", "Music", "Director (OP)". */
export type StaffCredit = { id: number; name: string; image: string | null; siteUrl: string; role: string }

export type TasteTitle = ListTitle & {
  /** AniList's community score out of 100; null when AniList has none yet. */
  meanScore: number | null
  popularity: number | null
  genres: string[]
  tags: TasteTag[]
  /** TV, MOVIE, OVA, …; null when AniList doesn't say. */
  format: string | null
  /** ORIGINAL, MANGA, LIGHT_NOVEL, …; null when AniList doesn't say. */
  source: string | null
  /** The first 25 credits by relevance, every role. */
  staff: StaffCredit[]
}
