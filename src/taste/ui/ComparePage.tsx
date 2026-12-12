// Compare (#113): two Taste Cards side by side with a thin strip between them (Taste Match and the title the two
// disagree on most), stacked with the strip between them on a phone. The saved picture is always the wide one: the
// board drawn at its real size, 1080 + STRIP_WIDTH + 1080 by 1350, like the single card. What it shows is decided by
// compareView.
import { useRef, useState, type CSSProperties, type FormEvent, type Ref } from 'react'
import { PageHeader } from '../../anilyze/ui/LookupParts.tsx'
import { Mochi } from '../../anilyze/ui/Bits.tsx'
import type { ToolSession } from '../../anilyze/types.ts'
import { useWidth } from '../../anilyze/ui/useWidth.ts'
import { TASTE_CARD } from '../tool.ts'
import { compareSearchFor, compareView, singleSearchFor, type StripModel } from './compareView.ts'
import { SaveButton } from './SaveButton.tsx'
import { compareFileName } from './saveView.ts'
import { CARD_HEIGHT, CARD_WIDTH, CardFrame, TasteCard } from './TasteCard.tsx'
import type { CardModel } from './tasteView.ts'
import { useCompare } from './useCompare.ts'
import './taste.css'

/** The strip's width on the wide board, in card pixels. */
export const STRIP_WIDTH = 420
// (taste.css lays the board out at 2 × 1080 + 420 = 2580px wide; keep the two in step.)
export const BOARD_WIDTH = CARD_WIDTH * 2 + STRIP_WIDTH
/** From this column width (CSS pixels) the cards sit side by side; under it they stack, as on a phone. */
const WIDE_FROM = 720

export function ComparePage({ session }: { session: ToolSession }) {
  const { search, own, load, lookUp, retry } = useCompare(session)
  const view = compareView({ search, own, load })
  const [typed, setTyped] = useState<{ a: string | null; b: string | null }>({ a: null, b: null })
  const a = typed.a ?? view.formPair.a
  const b = typed.b ?? view.formPair.b

  function submit(event: FormEvent) {
    event.preventDefault()
    const pair = { a: a.trim(), b: b.trim() }
    if (!pair.a || !pair.b) return
    setTyped({ a: null, b: null })
    lookUp(pair)
  }

  const { screen } = view
  const fields = (
    <>
      <input aria-label="AniList username" placeholder="AniList username" value={a} onChange={(e) => setTyped({ ...typed, a: e.target.value })} {...noAutoFix} />
      <span className="tc-vs">vs</span>
      <input aria-label="Second AniList username" placeholder="Their AniList username" value={b} onChange={(e) => setTyped({ ...typed, b: e.target.value })} {...noAutoFix} />
    </>
  )
  return (
    <>
      <PageHeader
        logo={
          <>
            Taste <b>Card</b>
          </>
        }
        links={view.crossLinks}
      >
        {screen.kind === 'compare' && (
          <form className="st-hdr-form tc-cmp-form" onSubmit={submit} role="search">
            {fields}
            <button type="submit" className="st-go">
              Compare
            </button>
          </form>
        )}
      </PageHeader>
      {screen.kind === 'compare' ? (
        <main className="st-wrap tc-cmp-wrap">
          <h1 className="tc-h1">
            {screen.a.userName} and {screen.b.userName}: Taste Match
          </h1>
          <Comparison a={screen.a} b={screen.b} strip={screen.strip} search={search} />
        </main>
      ) : (
        <main className="st-wrap st-search">
          <Mochi size={90} face={screen.kind === 'search' && screen.errors.length ? 'sad' : 'ok'} className={screen.kind === 'loading' ? 'bob' : undefined} />
          <h1>{screen.kind === 'loading' ? `Reading ${screen.userName}’s list…` : 'Compare two Taste Cards'}</h1>
          <form className="st-hero tc-cmp-hero" onSubmit={submit} role="search">
            {fields}
            <button type="submit" className="st-go" disabled={screen.kind === 'loading'} aria-label={screen.kind === 'loading' ? 'Loading' : undefined}>
              {screen.kind === 'loading' ? <span className="st-spin" /> : 'Compare'}
            </button>
          </form>
          {screen.kind === 'search' && screen.errors.length > 0 ? (
            <div className="st-errline" id="st-error" role="alert">
              {screen.errors.map((error) => (
                <p key={error.title}>
                  <b>{error.title}</b> {error.body}
                </p>
              ))}
              {screen.retry && (
                <button type="button" className="st-link" onClick={retry}>
                  Try again
                </button>
              )}
            </div>
          ) : (
            <>
              {screen.kind === 'loading' && (
                <p className="st-progress" role="status">
                  {screen.progress}
                </p>
              )}
              <p className="fine st-intro" aria-live="polite">
                {screen.kind === 'loading' ? TASTE_CARD.reading : 'Type two AniList usernames to see both Taste Cards side by side and how alike your tastes are.'}
              </p>
            </>
          )}
        </main>
      )}
    </>
  )
}

const noAutoFix = { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false } as const

/** Wide: the board scaled to the column. Narrow: card, strip, card; the wide board kept out of sight for the PNG. */
function Comparison({ a, b, strip, search }: { a: CardModel; b: CardModel; strip: StripModel; search: string }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const boardRef = useRef<HTMLElement>(null)
  const wide = width >= WIDE_FROM
  const scale = width ? width / BOARD_WIDTH : 0
  return (
    <div ref={ref}>
      {width > 0 &&
        (wide ? (
          <div className="tc-frame tc-board-frame" style={{ height: CARD_HEIGHT * scale }}>
            <Board ref={boardRef} a={a} b={b} strip={strip} style={{ transform: `scale(${scale})` }} />
          </div>
        ) : (
          <>
            <CardFrame card={a} />
            <Strip strip={strip} className="tc-strip-flat" />
            <CardFrame card={b} />
            <div className="tc-offstage" inert aria-hidden="true">
              <Board ref={boardRef} a={a} b={b} strip={strip} />
            </div>
          </>
        ))}
      {width > 0 && (
        <SaveButton
          key={`${a.userName} ${b.userName} ${wide}`}
          card={boardRef}
          userName={`${a.userName} and ${b.userName}`}
          fileName={compareFileName(a.userName, b.userName)}
          size={{ width: BOARD_WIDTH, height: CARD_HEIGHT }}
        />
      )}
      <p className="tc-cmp-links">
        <a href={singleSearchFor(search, a.userName)}>Just {a.userName}’s card</a>
        <a href={singleSearchFor(search, b.userName)}>Just {b.userName}’s card</a>
      </p>
    </div>
  )
}

function Board({ a, b, strip, style, ref }: { a: CardModel; b: CardModel; strip: StripModel; style?: CSSProperties; ref?: Ref<HTMLElement> }) {
  return (
    <section ref={ref} className="tc-board" style={style} aria-label={`${a.userName} and ${b.userName}: Taste Match`}>
      <div className="tc-slot">
        <TasteCard card={a} />
      </div>
      <Strip strip={strip} className="tc-strip" />
      <div className="tc-slot">
        <TasteCard card={b} />
      </div>
    </section>
  )
}

function Strip({ strip, className }: { strip: StripModel; className: string }) {
  return (
    <aside className={className}>
      <div className="tc-match">
        <span className="tc-pct">{strip.percent}</span>
        <b>Taste Match</b>
        <em className="tc-sub">{strip.note}</em>
      </div>
      {strip.disagree && (
        <div className="tc-dis">
          <b>Disagree most</b>
          <a href={strip.disagree.siteUrl || undefined}>{strip.disagree.name}</a>
          <span>{strip.disagree.liked}</span>
          <em className="tc-sub">{strip.disagree.scores}</em>
        </div>
      )}
    </aside>
  )
}

/** Under a single card (#113): a second name, and the comparison opens. */
export function CompareWith({ userName }: { userName: string }) {
  const [other, setOther] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    const b = other.trim()
    if (b) window.location.assign(compareSearchFor(window.location.search, { a: userName, b }))
  }
  return (
    <form className="tc-with" onSubmit={submit}>
      <input aria-label="Compare with AniList username" placeholder="Compare with… (AniList username)" value={other} onChange={(e) => setOther(e.target.value)} {...noAutoFix} />
      <button type="submit" className="st-go">
        Compare
      </button>
    </form>
  )
}
