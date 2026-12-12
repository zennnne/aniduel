// Taste Card's list read: one user's anime list by name over the list read every AniLyze tool shares
// (src/anilyze/listGateway.ts), with Taste Card's own media fields. Checked on a list of about 1,000 titles: a chunk of
// 500 with these fields still answers, in about 3 seconds.
import { readToolList } from '../anilyze/listGateway.ts'
import type { ListTitle } from '../anilyze/types.ts'
import type { StaffCredit, TasteSession, TasteTag, TasteTitle } from './types.ts'

/** Staff as Top Directors reads them: the first page of 25 credits by RELEVANCE, where a title's Directors come first. */
const TASTE_FIELDS = `meanScore
          popularity
          genres
          tags { name rank category isAdult isMediaSpoiler isGeneralSpoiler }
          format
          source
          staff(sort: [RELEVANCE], perPage: 25) { edges { role node { id name { full } image { large } siteUrl } } }`

type TasteMedia = {
  meanScore: number | null
  popularity: number | null
  genres: Array<string | null> | null
  tags: Array<{
    name: string
    rank: number | null
    category: string | null
    isAdult: boolean | null
    isMediaSpoiler: boolean | null
    isGeneralSpoiler: boolean | null
  } | null> | null
  format: string | null
  source: string | null
  staff: {
    edges: Array<{
      role: string | null
      node: { id: number; name: { full: string | null }; image: { large: string | null } | null; siteUrl: string } | null
    }>
  } | null
}

type TasteFields = Omit<TasteTitle, keyof ListTitle>

function tasteFieldsOf(media: TasteMedia): TasteFields {
  const tags: TasteTag[] = []
  for (const tag of media.tags ?? []) {
    if (!tag) continue
    tags.push({
      name: tag.name,
      rank: tag.rank ?? 0,
      category: tag.category,
      isAdult: tag.isAdult ?? false,
      isMediaSpoiler: tag.isMediaSpoiler ?? false,
      isGeneralSpoiler: tag.isGeneralSpoiler ?? false,
    })
  }
  const staff: StaffCredit[] = []
  for (const { role, node } of media.staff?.edges ?? []) {
    if (!node || !role) continue
    staff.push({ id: node.id, name: node.name.full ?? '', image: node.image?.large ?? null, siteUrl: node.siteUrl, role })
  }
  return {
    meanScore: media.meanScore ?? null,
    popularity: media.popularity ?? null,
    genres: (media.genres ?? []).filter((genre): genre is string => Boolean(genre)),
    tags,
    format: media.format ?? null,
    source: media.source ?? null,
    staff,
  }
}

/** The user's whole anime list, every status, following every chunk, with what Taste Card reads of each title. */
export function readTasteList(session: TasteSession, userName: string, onChunk?: (titles: number) => void): Promise<TasteTitle[]> {
  return readToolList<TasteMedia, TasteFields>(session, userName, TASTE_FIELDS, tasteFieldsOf, onChunk)
}
