// Turns the Taste Card into a 1080x1350 PNG (or Compare's two cards and strip into one wide one) in the browser (#112, ADR 0017): the card is already drawn at its real
// size and only scaled down on screen, so the export takes it unscaled, with its web fonts and its AniList pictures
// (served with CORS by s4.anilist.co) drawn in.
import { toBlob } from 'html-to-image'
import { CARD_HEIGHT, CARD_WIDTH } from './TasteCard.tsx'

/** The picture's size: one card's by default, Compare's wide board (#113) when given. */
export type ExportSize = { width: number; height: number }

export async function exportCard(card: HTMLElement, { width, height }: ExportSize = { width: CARD_WIDTH, height: CARD_HEIGHT }): Promise<Blob> {
  const blob = await toBlob(card, {
    width,
    height,
    canvasWidth: width,
    canvasHeight: height,
    pixelRatio: 1,
    style: { transform: 'none', visibility: 'visible' },
  })
  if (!blob) throw new Error('The card could not be drawn.')
  return blob
}
