// The Title's rules over the card's parts (#106 Word bank, #107). The boxes that feed the noun come with their own
// tickets, so their parts are given here by hand.
import { describe, expect, it } from 'vitest'
import { titleOf, type TitleParts } from './title.ts'

const nothing: TitleParts = {
  hype: null,
  scoring: 'In line with the crowd',
  decides: 'Gives it time',
  crew: [],
  above: [],
  fit: null,
  lean: [],
}
const title = (parts: Partial<TitleParts>) => titleOf({ ...nothing, ...parts })

describe('the Title’s lead word', () => {
  it('comes from the far ends of the hype meter first', () => {
    expect(title({ hype: 'Hype-proof', scoring: 'Strict, well below the crowd' }).title).toBe('The Hype-Proof Watcher')
    expect(title({ hype: 'Against the grain' }).title).toBe('The Against-the-Grain Watcher')
    expect(title({ hype: 'Rides the hype' }).title).toBe('The Crowd-Riding Watcher')
  })

  it('from Scoring when the meter sits in the middle, then from how soon the user drops', () => {
    expect(title({ hype: 'Follows the crowd', scoring: 'Generous, well above the crowd' }).title).toBe('The Big-Hearted Watcher')
    expect(title({ hype: 'Middle of the road', decides: 'Decides fast' }).title).toBe('The Quick-Draw Watcher')
    expect(title({ decides: 'Sees it through' }).title).toBe('The Never-Quit Watcher')
  })
})

describe('the Title’s noun', () => {
  it('comes from the clearest of Favourite crew, Taste beyond expectation and Best fit', () => {
    const parts = {
      crew: [{ kind: 'music', z: 3 }, { kind: 'director', z: 2.6 }, { kind: 'music', z: 2.5 }],
      above: [{ name: 'Iyashikei', z: 3.5 }],
      fit: { key: 'MOVIE', z: 4 },
    } as const
    expect(title({ ...parts, hype: 'Hype-proof' })).toEqual({
      title: 'The Hype-Proof Big-Screen Buff',
      line: 'Hype doesn’t sway your scores; movies bring out your best scores.',
    })
    expect(title({ ...parts, fit: null }).title).toBe('The Steady Comfy Soul')
    expect(title({ ...parts, fit: null, above: [] })).toEqual({ title: 'The Steady Soundtrack Devotee', line: 'The music leads you.' })
  })

  it('takes the first tag above Expectation that has a family, else Taste Explorer', () => {
    expect(title({ above: [{ name: 'Elf', z: 4 }, { name: 'Tragedy', z: 3 }] }).title).toBe('The Steady Tearjerker Seeker')
    expect(title({ above: [{ name: 'Elf', z: 4 }] }).title).toBe('The Steady Taste Explorer')
  })

  it('leans on tags at the looser bar only when no box has a result', () => {
    const lean = [{ name: 'Elf', mean: 9, z: 1.6 }, { name: 'Mecha', mean: 7, z: 2 }]
    expect(title({ lean }).title).toBe('The Steady Mecha Pilot')
    expect(title({ lean, fit: { key: 'ORIGINAL', z: 2.6 } }).title).toBe('The Steady Original Seeker')
  })

  it('skips a Best fit group with no noun', () => {
    expect(title({ fit: { key: 'TV', z: 3 }, decides: 'Decides fast' })).toEqual({ title: 'The Quick-Draw Watcher', line: 'You know in a few episodes.' })
  })
})

describe('the fallback', () => {
  it('is The Steady Watcher when nothing on the card says more', () => {
    expect(title({})).toEqual({ title: 'The Steady Watcher', line: 'Your scores follow the crowd’s, and no kind of show stands out.' })
  })
})
