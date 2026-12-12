// Turns the Taste Card into a 1080x1350 PNG in the browser (#112, ADR 0017): the card is already drawn at its real
// size and only scaled down on screen, so the export takes it unscaled, with its web fonts and its AniList pictures
// (served with CORS by s4.anilist.co) drawn in.
import { toBlob } from 'html-to-image'
import { CARD_HEIGHT, CARD_WIDTH } from './TasteCard.tsx'

export async function exportCard(card: HTMLElement): Promise<Blob> {
  const blob = await toBlob(card, {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    canvasWidth: CARD_WIDTH,
    canvasHeight: CARD_HEIGHT,
    pixelRatio: 1,
    style: { transform: 'none', visibility: 'visible' },
  })
  if (!blob) throw new Error('The card could not be drawn.')
  return blob
}
