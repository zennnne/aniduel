// Favourite crew (#106, #107 §5): the directors, composers and series writers whose titles sit furthest above the user's
// Expectation, each over at least CREW_MIN_FRANCHISES Franchises and passing the chance test.
import { isDirector, OPENING_OR_ENDING } from '../directors/directorGateway.ts'
import { groupsBy, type Expectation } from './expectation.ts'
import type { CrewKind } from './title.ts'
import { CREW_MAX, CREW_MIN_FRANCHISES, CREW_MIN_Z } from './numbers.ts'

/** The roles Favourite crew reads, as the card writes them under a name. */
export type CrewRole = CrewKind

/** One person in the box: who they are, the role they count for, and their group's numbers. */
export type CrewPick = {
  id: number
  name: string
  image: string | null
  siteUrl: string
  role: CrewRole
  /** Franchise-weighted mean Gap of their titles, on 0-100. */
  meanGap: number
  z: number
  franchises: number
}

/**
 * The role a credit counts for: Top Directors' Director rule; `Music` and `Series Composition` (writer) with the same
 * rule about openings and endings ("Music (OP)" doesn't count). Anything else: null.
 */
export function crewRoleOf(role: string): CrewRole | null {
  if (isDirector(role)) return 'director'
  const at = role.indexOf('(')
  const head = (at === -1 ? role : role.slice(0, at)).trim()
  const paren = at === -1 ? '' : role.slice(at + 1)
  if (OPENING_OR_ENDING.some((pattern) => pattern.test(paren))) return null
  if (head === 'Music') return 'music'
  if (head === 'Series Composition') return 'writer'
  return null
}

type CrewKey = Omit<CrewPick, 'meanGap' | 'z' | 'franchises'>

/**
 * Up to CREW_MAX people, strongest (largest z) first. A person counts once per title in each role, and once on the card,
 * for their stronger role. Empty when nobody passes: the box is left off.
 */
export function favouriteCrew(expectation: Expectation): CrewPick[] {
  const people = new Map<string, CrewKey>()
  const groups = groupsBy(expectation, ({ title }) =>
    title.staff.flatMap((credit) => {
      const role = crewRoleOf(credit.role)
      if (!role) return []
      const key = `${role}:${credit.id}`
      if (!people.has(key)) people.set(key, { id: credit.id, name: credit.name, image: credit.image, siteUrl: credit.siteUrl, role })
      return [key]
    }),
  )
  const passing = [...groups]
    .filter(([, group]) => group.franchises >= CREW_MIN_FRANCHISES && group.z >= CREW_MIN_Z)
    .sort(([, a], [, b]) => b.z - a.z)
  const picks = new Map<number, CrewPick>()
  for (const [key, { gap, z, franchises }] of passing) {
    const person = people.get(key)!
    if (!picks.has(person.id)) picks.set(person.id, { ...person, meanGap: gap, z, franchises })
  }
  return [...picks.values()].slice(0, CREW_MAX)
}
