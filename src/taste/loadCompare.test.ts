// Compare's load (#113) on the dev fake AniList: Fake Zen and Fake Mio, read one after the other.
import { describe, expect, it } from 'vitest'
import { fakeToolSession } from '../dev/fakeSession.ts'
import { loadCompare } from './loadCompare.ts'

describe('loadCompare', () => {
  it('reads both lists one after the other, then their Taste Match and the title they disagree on most', async () => {
    const order: string[] = []
    const { fetch } = fakeToolSession()
    const loaded = await loadCompare({ fetch, token: null }, { a: 'Fake Zen', b: 'Fake Mio' }, (side, progress) => order.push(`${side} ${progress.step}`))
    expect(order).toEqual(['a list', 'a favourites', 'b list', 'b favourites'])
    expect(loaded.a).toMatchObject({ ok: true, result: { userName: 'Fake Zen' } })
    expect(loaded.b).toMatchObject({ ok: true, result: { userName: 'Fake Mio' } })
    // Fake Mio scores everything half-way up to 100 but splits from Fake Zen on Sword Art Online most.
    expect(loaded.match?.percent).toBeGreaterThanOrEqual(50)
    expect(loaded.match?.disagreeMost).toMatchObject({ title: { title: { romaji: 'Sword Art Online' } }, likedBy: 'b' })
  })

  it('keeps each name’s own failure, and has no Taste Match then', async () => {
    const { fetch } = fakeToolSession()
    const loaded = await loadCompare({ fetch, token: null }, { a: 'Fake Zen', b: 'nobody' })
    expect(loaded).toMatchObject({ a: { ok: true }, b: { ok: false, failure: { kind: 'no-such-user' } }, match: null })
  })
})
