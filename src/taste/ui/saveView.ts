// What the Save PNG button beside the Taste Card shows (#112), and how the saved file is named and handed over. Pure:
// SaveButton renders it and does what it says.

/** Where the save is: waiting for the card's pictures, ready, turning the card into a PNG, or failed. */
export type SaveState =
  | { kind: 'waiting'; picturesLeft: number }
  | { kind: 'ready' }
  | { kind: 'saving' }
  | { kind: 'failed' }

export type SaveButtonView = { label: string; disabled: boolean; error: string | null }

/** The button is pressable only once the whole card, its avatar and covers included, has loaded, and not mid-save. */
export function saveButtonView(state: SaveState): SaveButtonView {
  switch (state.kind) {
    case 'waiting':
      return { label: 'Save PNG', disabled: true, error: null }
    case 'ready':
      return { label: 'Save PNG', disabled: false, error: null }
    case 'saving':
      return { label: 'Saving…', disabled: true, error: null }
    case 'failed':
      return { label: 'Save PNG', disabled: false, error: 'Couldn’t make the picture. Try again.' }
  }
}

/** `<user>-taste-card.png`, with anything a file name can't hold taken out. */
export function saveFileName(userName: string): string {
  const safe = userName.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '')
  return `${safe || 'anilist'}-taste-card.png`
}

/** Compare's picture (#113): `<user>-vs-<other>-taste-match.png`. */
export function compareFileName(nameA: string, nameB: string): string {
  const stem = (name: string) => saveFileName(name).replace(/-taste-card\.png$/, '')
  return `${stem(nameA)}-vs-${stem(nameB)}-taste-match.png`
}

/** What the browser can do with the file: `download` saves it, `show` opens it full screen to long-press and save. */
export type SaveMode = 'download' | 'show'

/**
 * Phones get the picture full screen, with a download link under it: many phone browsers (in-app ones above all)
 * ignore a download or tuck the file away where it's hard to find, and a long-press saves it to the photos. A browser
 * that can't download at all gets the same.
 */
export function saveModeOf(canDownload: boolean, coarsePointer: boolean): SaveMode {
  return canDownload && !coarsePointer ? 'download' : 'show'
}
