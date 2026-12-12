// Taste Card's numbers, as the research ticket (#107, docs/research/taste-card.md) set them; the owner can change them.

/** Counted titles the card needs at all: fewer, and the page says too few are scored and draws no card. */
export const MIN_COUNTED = 20

/** Under this many scored titles, a line beside the card invites the user to score more on AniList. */
export const SCORE_MORE_UNDER = 150

/** The Title when nothing on the card says more (#106's Word bank). */
export const FALLBACK_TITLE = 'The Steady Watcher'

/** Favourite crew: a person needs titles in at least this many Franchises, and a z of at least CREW_MIN_Z. */
export const CREW_MIN_FRANCHISES = 3
export const CREW_MIN_Z = 1.5
/** People shown at most in Favourite crew. */
export const CREW_MAX = 3

/** Versus the hype needs this many Franchises with an AniList popularity: on shorter lists the ratio swung. */
export const HYPE_MIN_FRANCHISES = 100
/**
 * And an Expectation that rises at least this much (0-100 points) per tenfold popularity: below it the ratio divides
 * by almost nothing.
 */
export const HYPE_MIN_CROWD_SLOPE = 0.5
/** Least liked hit: the popularity (AniList users with it on their list) a title needs to count as a hit. */
export const HIT_MIN_POPULARITY = 150_000
