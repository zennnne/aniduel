// The Compare page's view (#113): the share link with both names, each name's own failure, and what the strip says.
import { describe, expect, it } from 'vitest'
import type { ToolFailure } from '../../anilyze/load.ts'
import type { TasteMatch } from '../compare.ts'
import type { TasteCard, TasteCardLoad } from '../loadTasteCard.ts'
import type { CompareLoad } from '../loadCompare.ts'
import type { Style } from '../style.ts'
import type { TasteTitle } from '../types.ts'
import { compareFileName } from './saveView.ts'
import { compareSearchFor, compareView, pairOf, singleSearchFor, type CompareViewInput } from './compareView.ts'

const view = (input: Partial<CompareViewInput>) => compareView({ search: '', own: { kind: 'none' }, load: { kind: 'idle' }, ...input })
const pair = { a: 'zen', b: 'Mio' }

function title(mediaId: number, english: string | null, score: number): TasteTitle {
  return {
    mediaId,
    status: 'COMPLETED',
    score,
    progress: 12,
    repeat: 0,
    episodes: 12,
    duration: 24,
    relations: [],
    title: { romaji: `Romaji ${mediaId}`, english, native: null },
    coverUrl: null,
    coverColor: null,
    bannerUrl: null,
    siteUrl: `https://anilist.co/anime/${mediaId}`,
    meanScore: 70,
    popularity: 1000,
    genres: [],
    tags: [],
    format: 'TV',
    source: 'MANGA',
    staff: [],
  }
}

const STYLE: Style = { signature: null, scoring: 'In line with the crowd', decides: { heading: 'Sees it through', value: 'Finished everything' }, guilty: [] }

const card = (userName: string): TasteCardLoad => ({ ok: true, result: { userName, avatar: null, top3: [], counted: [], scoredCount: 200, expectation: null, taste: null, bestFit: null, title: { title: 'The Steady Watcher', line: null }, style: STYLE, crew: [], hype: null } satisfies TasteCard })
const failed = (failure: ToolFailure): TasteCardLoad => ({ ok: false, failure })
const match = (more: Partial<TasteMatch> = {}): TasteMatch => ({ percent: 63, sharedFranchises: 12, disagreeMost: null, ...more })
const loaded = (compare: CompareLoad) => ({ load: { kind: 'loaded', pair, loaded: compare } as const })

describe('the share link', () => {
  it('loads both names of ?user=&vs= straight away', () => {
    expect(view({ search: '?user=zen&vs=Mio' })).toMatchObject({ loadNow: pair, formPair: pair })
  })

  it('loads nothing with only one name, and fills in the logged-in user as the first', () => {
    expect(view({ search: '?vs=Mio', own: { kind: 'known', name: 'Kai' } })).toMatchObject({ loadNow: null, formPair: { a: 'Kai', b: 'Mio' } })
  })

  it('loads nothing more once the comparison is loading or loaded', () => {
    expect(view({ search: '?user=zen&vs=Mio', load: { kind: 'loading', pair } }).loadNow).toBeNull()
    expect(view({ search: '?user=zen&vs=Mio', ...loaded({ a: card('zen'), b: card('Mio'), match: match() }) }).loadNow).toBeNull()
  })

  it('is built with both names, keeping the rest of the query, and leads back to each single card', () => {
    expect(compareSearchFor('?fake-anilist', pair)).toBe('?fake-anilist=&user=zen&vs=Mio')
    expect(pairOf(compareSearchFor('', { a: 'A B', b: 'C&D' }))).toEqual({ a: 'A B', b: 'C&D' })
    expect(singleSearchFor('?user=zen&vs=Mio', 'Mio')).toBe('?user=Mio')
  })

  it('keeps the header’s links on the first name', () => {
    const links = view({ search: '?user=zen&vs=Mio' }).crossLinks
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) expect(link.href).toContain('user=zen')
  })
})

describe('while loading', () => {
  it('says whose list is being read: the first, then the second', () => {
    expect(view({ load: { kind: 'loading', pair } }).screen).toMatchObject({ kind: 'loading', userName: 'zen' })
    const second = view({ load: { kind: 'loading', pair, side: 'b', progress: { step: 'list', titles: 500 } } }).screen
    expect(second).toMatchObject({ kind: 'loading', userName: 'Mio', progress: '500 titles so far…' })
  })
})

describe('a name that fails', () => {
  it('shows that name’s own failure', () => {
    const screen = view(loaded({ a: card('zen'), b: failed({ kind: 'no-such-user' }), match: null })).screen
    expect(screen).toMatchObject({ kind: 'search', retry: false })
    expect(screen.kind === 'search' && screen.errors.map((error) => error.title)).toEqual(['There’s no AniList user called “Mio”.'])
  })

  it('shows both failures when both fail, and offers to try again when one may pass', () => {
    const screen = view(loaded({ a: failed({ kind: 'private-list' }), b: failed({ kind: 'rate-limited' }), match: null })).screen
    expect(screen).toMatchObject({ kind: 'search', retry: true })
    expect(screen.kind === 'search' && screen.errors.map((error) => error.title)).toEqual(['zen’s list is private.', 'AniList is busy right now.'])
  })
})

describe('the strip', () => {
  it('shows the Taste Match % and what it was read from', () => {
    const screen = view(loaded({ a: card('zen'), b: card('Mio'), match: match() })).screen
    expect(screen).toMatchObject({ kind: 'compare', a: { userName: 'zen' }, b: { userName: 'Mio' } })
    expect(screen.kind === 'compare' && screen.strip).toMatchObject({
      percent: '63%',
      note: 'From 12 shows you both scored, and how you each rate genres and tags.',
      disagree: null,
    })
  })

  it('reads from the genres and tags alone with no shows in common, and says when there is too little to tell', () => {
    const fromTags = view(loaded({ a: card('zen'), b: card('Mio'), match: match({ sharedFranchises: 0, percent: 40 }) })).screen
    expect(fromTags.kind === 'compare' && fromTags.strip.note).toBe('From how you each rate genres and tags: no shows in common yet.')
    const none = view(loaded({ a: card('zen'), b: card('Mio'), match: match({ sharedFranchises: 1, percent: null }) })).screen
    expect(none.kind === 'compare' && none.strip).toMatchObject({ percent: '?', note: 'Too little in common to tell yet. Score more of the same shows.' })
  })

  it('names the title they disagree on most, who liked it, and both scores', () => {
    const disagreeMost = { title: title(7, 'Sword Art Online', 6), likedBy: 'b', scoreA: 6, scoreB: 9.5 } as const
    const screen = view(loaded({ a: card('zen'), b: card('Mio'), match: match({ disagreeMost }) })).screen
    expect(screen.kind === 'compare' && screen.strip.disagree).toEqual({
      name: 'Sword Art Online',
      siteUrl: 'https://anilist.co/anime/7',
      liked: 'Mio liked it more',
      scores: 'zen 6 · Mio 9.5',
    })
  })
})

describe('the saved picture', () => {
  it('is named for both users', () => {
    expect(compareFileName('zen', 'Fake Mio')).toBe('zen-vs-Fake-Mio-taste-match.png')
  })
})
