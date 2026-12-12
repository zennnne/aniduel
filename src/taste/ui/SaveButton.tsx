// The Save PNG button beside the Taste Card (#112): pressable once the card and its pictures have loaded, it saves
// the card as `<user>-taste-card.png`, or on a phone shows it full screen to long-press and save.
import { useEffect, useState, type RefObject } from 'react'
import { exportCard, type ExportSize } from './exportCard.ts'
import { saveButtonView, saveFileName, saveModeOf, type SaveState } from './saveView.ts'

type SaveButtonProps = {
  card: RefObject<HTMLElement | null>
  userName: string
  /** Compare (#113): its own file name and the wide board's size, in place of one card's. */
  fileName?: string
  size?: ExportSize
}

export function SaveButton({ card, userName, fileName = saveFileName(userName), size }: SaveButtonProps) {
  const [state, setState] = useState<SaveState>({ kind: 'waiting', picturesLeft: 0 })
  const [shown, setShown] = useState<string | null>(null)

  useEffect(() => {
    const node = card.current
    if (!node) return
    const pending = [...node.querySelectorAll('img')].filter((img) => !img.complete)
    const settle = () => {
      const left = pending.filter((img) => !img.complete).length
      setState(left ? { kind: 'waiting', picturesLeft: left } : { kind: 'ready' })
    }
    settle()
    for (const img of pending) {
      img.addEventListener('load', settle)
      img.addEventListener('error', settle)
    }
    return () => {
      for (const img of pending) {
        img.removeEventListener('load', settle)
        img.removeEventListener('error', settle)
      }
    }
  }, [card, userName])

  useEffect(() => (shown ? () => URL.revokeObjectURL(shown) : undefined), [shown])

  async function save() {
    const node = card.current
    if (!node) return
    setState({ kind: 'saving' })
    try {
      await document.fonts.ready
      const url = URL.createObjectURL(await exportCard(node, size))
      const mode = saveModeOf('download' in HTMLAnchorElement.prototype, matchMedia('(pointer: coarse)').matches)
      if (mode === 'download') {
        download(url, fileName)
        setTimeout(() => URL.revokeObjectURL(url), 30_000)
      } else {
        setShown(url)
      }
      setState({ kind: 'ready' })
    } catch {
      setState({ kind: 'failed' })
    }
  }

  const view = saveButtonView(state)
  return (
    <div className="tc-save">
      <button type="button" className="st-go" disabled={view.disabled} onClick={save}>
        {view.label}
      </button>
      {view.error && (
        <p className="tc-save-err" role="alert">
          {view.error}
        </p>
      )}
      {shown && (
        <div className="tc-shown" role="dialog" aria-modal="true" aria-label="Your Taste Card picture">
          <img src={shown} alt={`${userName}’s Taste Card`} />
          <p>Press and hold the picture to save it.</p>
          <div className="tc-shown-acts">
            <a className="st-go" href={shown} download={fileName}>
              Download
            </a>
            <button type="button" className="st-go" onClick={() => setShown(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function download(url: string, fileName: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
}
