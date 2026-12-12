// The Taste Card page's view: who is looked up, what it says when it can't make a card, and what the card shows.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ToolFailure } from '../../anilyze/load.ts'
import type { TasteCard, TasteCardLoad } from '../loadTasteCard.ts'
import type { TasteTitle } from '../types.ts'
import { tasteView, type TasteViewInput } from './tasteView.ts'

const view = (input: Partial<TasteViewInput>) => tasteView({ search: '', own: { kind: 'none' }, load: { kind: 'idle' }, ...input })
const zen = { kind: 'known', name: 'zen' } as const

function title(mediaId: number, english: string | null, cover: string | null = `https://img/${mediaId}.jpg`): TasteTitle {
  return {
    mediaId,
    status: 'COMPLETED',
    score: 9,
    progress: 12,
    repeat: 0,
    episodes: 12,
    duration: 24,
    relations: [],
    title: { romaji: `Romaji ${mediaId}`, english, native: null },
    coverUrl: cover,
    coverColor: '#e4a15d',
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

function made(card: Partial<TasteCard> = {}): TasteCardLoad {
  const result: TasteCard = { userName: 'Friend', avatar: 'https://avatar', top3: [], counted: [], scoredCount: 200, expectation: null, taste: null, bestFit: null }
  return { ok: true, result: { ...result, ...card } }
}

const loaded = (result: TasteCardLoad, userName = 'Friend') => ({ load: { kind: 'loaded', userName, loaded: result } as const })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('who the page looks up', () => {
  it('loads a shared ?user= link straight away, even for someone logged in as another user', () => {
    expect(view({ search: '?user=Friend', own: zen })).toMatchObject({ loadNow: 'Friend', formName: 'Friend' })
  })

  it('fills in the logged-in user’s own name without loading it', () => {
    expect(view({ own: zen })).toMatchObject({ loadNow: null, formName: 'zen', screen: { kind: 'search', error: null } })
  })

  it('loads nothing more once a name is loading or loaded', () => {
    expect(view({ search: '?user=Friend', load: { kind: 'loading', userName: 'Friend' } }).loadNow).toBeNull()
    expect(view({ search: '?user=Friend', ...loaded(made()) }).loadNow).toBeNull()
  })

  it('shows the name being read while it loads', () => {
    expect(view({ load: { kind: 'loading', userName: 'Friend' } }).screen).toEqual({
      kind: 'loading',
      userName: 'Friend',
      progress: 'Asking AniList for the list…',
    })
  })
})

describe('the links to the other pages', () => {
  beforeEach(() => vi.stubEnv('BASE_URL', '/aniduel/'))

  it('open Top Studios and Top Directors for the same ?user=', () => {
    expect(view({ search: '?user=Fake%20Zen' }).crossLinks).toEqual([
      { text: '🏢 Top Studios →', href: '/aniduel/anilyze/studios/?user=Fake%20Zen' },
      { text: '🎬 Top Directors →', href: '/aniduel/anilyze/directors/?user=Fake%20Zen' },
    ])
  })

  it('open them blank with no ?user=', () => {
    expect(view({}).crossLinks.map((link) => link.href)).toEqual(['/aniduel/anilyze/studios/', '/aniduel/anilyze/directors/'])
  })

  it('keep the fake AniList switch under npm run dev', () => {
    vi.stubGlobal('window', { location: { search: '?fake-anilist&user=Fake%20Zen' } })
    vi.stubEnv('DEV', true)
    expect(view({ search: '?fake-anilist&user=Fake%20Zen' }).crossLinks[0].href).toBe('/aniduel/anilyze/studios/?fake-anilist&user=Fake%20Zen')
  })
})

describe('when it cannot make a card', () => {
  const failed = (failure: ToolFailure) => view(loaded({ ok: false, failure })).screen

  it('says there is no such user, under the search', () => {
    expect(failed({ kind: 'no-such-user' })).toMatchObject({ kind: 'search', error: { title: 'There’s no AniList user called “Friend”.', retry: false } })
  })

  it('says the list is private', () => {
    expect(failed({ kind: 'private-list' })).toMatchObject({ error: { title: 'Friend’s list is private.' } })
  })

  it('says how many titles count and how many Taste Card needs', () => {
    expect(failed({ kind: 'too-few-scored', scored: 12 })).toEqual({
      kind: 'search',
      error: {
        title: 'Friend has scored only 12 titles.',
        body: 'Taste Card needs at least 20 scored titles to read a taste. Score more on AniList and try again.',
        retry: false,
      },
    })
  })

  it('offers a retry when AniList is busy or can’t be reached', () => {
    expect(failed({ kind: 'rate-limited' })).toMatchObject({ error: { retry: true } })
    expect(failed({ kind: 'unreachable' })).toMatchObject({ error: { retry: true } })
  })
})

describe('the card', () => {
  it('has the user’s name as AniList writes it, their avatar and, for now, the fallback Title', () => {
    const { screen } = view({ search: '?user=friend', ...loaded(made(), 'friend') })
    expect(screen).toMatchObject({ kind: 'card', card: { userName: 'Friend', avatar: 'https://avatar', title: 'The Steady Watcher', titleLine: null } })
  })

  it('pins the Top 3 1, 2, 3 by English title, romaji where there is none, with their covers', () => {
    const { screen } = view(loaded(made({ top3: [title(1, 'One'), title(2, null), title(3, 'Three', null)] })))
    if (screen.kind !== 'card') throw new Error(`expected a card, got ${screen.kind}`)
    expect(screen.card.top3).toEqual([
      { pin: 1, name: 'One', cover: 'https://img/1.jpg', coverColor: '#e4a15d', siteUrl: 'https://anilist.co/anime/1' },
      { pin: 2, name: 'Romaji 2', cover: 'https://img/2.jpg', coverColor: '#e4a15d', siteUrl: 'https://anilist.co/anime/2' },
      { pin: 3, name: 'Three', cover: null, coverColor: '#e4a15d', siteUrl: 'https://anilist.co/anime/3' },
    ])
  })

  const cardOf = (result: TasteCardLoad) => {
    const { screen } = view(loaded(result))
    if (screen.kind !== 'card') throw new Error(`expected a card, got ${screen.kind}`)
    return screen.card
  }
  const chip = (name: string, gap: number) => ({ kind: 'tag' as const, name, gap, z: 3, franchises: 9 })
  const fit = { groups: [{ kind: 'format' as const, value: 'MOVIE', words: 'Movies', gap: 9, z: 3, franchises: 9 }], words: 'Movies & originals' }

  it('frames the boxes and Style items still to come, with what each measures', () => {
    const card = cardOf(made())
    expect(card.boxes.map((box) => box.heading)).toEqual(['Favourite crew', 'Versus the hype'])
    expect(card.style.map((item) => item.heading)).toEqual(['Signature', 'Scoring', 'Decides fast', 'Guilty pleasures'])
    expect(card.style.every((item) => item.line && item.value === null)).toBe(true)
  })

  it('shows Taste beyond expectation’s chips above and below, by name only, first on the card', () => {
    const card = cardOf(made({ taste: { above: [chip('Denpa', 12), chip('Yuri', 9)], below: [chip('Gore', -8)] } }))
    expect(card.boxes[0]).toEqual({
      name: 'taste',
      heading: 'Taste beyond expectation',
      line: 'Scored above or below what AniList fans predict',
      chips: { above: ['Denpa', 'Yuri'], below: ['Gore'] },
    })
  })

  it('shows Best fit in plain words, last in the Style panel', () => {
    const card = cardOf(made({ bestFit: fit }))
    expect(card.style.at(-1)).toEqual({ heading: 'Best fit', line: 'Kinds of show that suit you best', value: 'Movies & originals' })
  })
})

describe('the line asking for more scores', () => {
  const line = (scoredCount: number) => {
    const { screen } = view(loaded(made({ scoredCount })))
    if (screen.kind !== 'card') throw new Error(`expected a card, got ${screen.kind}`)
    return screen.scoreMore
  }

  it('shows under 150 scored titles, with how many more', () => {
    expect(line(40)).toBe('Score 110 more shows on AniList for a sharper card.')
    expect(line(149)).toBe('Score 1 more show on AniList for a sharper card.')
  })

  it('goes away at 150 and above', () => {
    expect(line(150)).toBeNull()
    expect(line(900)).toBeNull()
  })
})
