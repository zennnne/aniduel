// The Save PNG button beside the Taste Card: when it can be pressed, the file's name and how the file is handed over.
import { describe, expect, it } from 'vitest'
import { saveButtonView, saveFileName, saveModeOf } from './saveView.ts'

describe('the Save PNG button', () => {
  it('is disabled until the whole card has loaded, pictures included', () => {
    expect(saveButtonView({ kind: 'waiting', picturesLeft: 3 })).toEqual({ label: 'Save PNG', disabled: true, error: null })
  })

  it('can be pressed once everything on the card has loaded', () => {
    expect(saveButtonView({ kind: 'ready' })).toEqual({ label: 'Save PNG', disabled: false, error: null })
  })

  it('says it is saving, and can’t be pressed again meanwhile', () => {
    expect(saveButtonView({ kind: 'saving' })).toEqual({ label: 'Saving…', disabled: true, error: null })
  })

  it('says when the picture couldn’t be made, and can be pressed again', () => {
    expect(saveButtonView({ kind: 'failed' })).toMatchObject({ disabled: false, error: 'Couldn’t make the picture. Try again.' })
  })
})

describe('the saved file', () => {
  it('is named after the user', () => {
    expect(saveFileName('zennnne')).toBe('zennnne-taste-card.png')
  })

  it('keeps out what a file name can’t hold', () => {
    expect(saveFileName('Fake Zen')).toBe('Fake-Zen-taste-card.png')
    expect(saveFileName('a/b:c')).toBe('a-b-c-taste-card.png')
    expect(saveFileName('///')).toBe('anilist-taste-card.png')
  })

  it('downloads on a desktop browser', () => {
    expect(saveModeOf(true, false)).toBe('download')
  })

  it('opens full screen on a phone, or where the browser can’t download', () => {
    expect(saveModeOf(true, true)).toBe('show')
    expect(saveModeOf(false, false)).toBe('show')
  })
})
