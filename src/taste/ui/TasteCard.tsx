// The Taste Card itself in the Pastel look (#106): drawn at its real size, 1080x1350, so the PNG export (exportCard) is the
// card as is, and scaled on screen to fit its column. Boxes and Style items the model leaves out are simply not drawn;
// the grid and the panel close up around the rest.
import type { CSSProperties, Ref } from 'react'
import { useWidth } from '../../anilyze/ui/useWidth.ts'
import type { CardBox, CardModel, CardTop, CrewMember, HypeMeter, StyleItem } from './tasteView.ts'

export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1350

/** The Top 3 fanned as in the Pastel prototype: where each cover sits and how it tilts, #1 in the middle and raised. */
const FAN = [
  { left: 69, top: 12, rotate: -5 },
  { left: 369, top: 0, rotate: 0 },
  { left: 669, top: 12, rotate: 5 },
]

/** Dark text on a light cover colour, white on a dark one, for a title shown without its cover. */
function inkOn(colour: string | null): string {
  if (!colour || !/^#[0-9a-f]{6}$/i.test(colour)) return '#21323a'
  const n = parseInt(colour.slice(1), 16)
  const luminance = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return luminance > 0.62 ? '#1a1a1a' : '#fff'
}

/** The card scaled to the width of its column, keeping its 1080x1350 shape. */
export function CardFrame({ card, cardRef }: { card: CardModel; cardRef?: Ref<HTMLElement> }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const scale = width ? width / CARD_WIDTH : 0
  return (
    <div ref={ref} className="tc-frame" style={{ height: scale ? CARD_HEIGHT * scale : undefined }}>
      <TasteCard ref={cardRef} card={card} style={{ transform: `scale(${scale})`, visibility: scale ? undefined : 'hidden' }} />
    </div>
  )
}

export function TasteCard({ card, style, ref }: { card: CardModel; style?: CSSProperties; ref?: Ref<HTMLElement> }) {
  const box = (name: CardBox['name']) => card.boxes.find((b) => b.name === name)
  const [taste, crew, hype] = [box('taste'), box('crew'), box('hype')]
  // As in the prototype: Taste beyond expectation and Favourite crew share the first row, Versus the hype has the second
  // to itself. A box that is left off lets its neighbour take the whole row, and a missing row closes up.
  const rows = (taste || crew ? 1 : 0) + (hype ? 1 : 0)
  return (
    <article ref={ref} className="tc-card" style={style} aria-label={`${card.userName}’s Taste Card`}>
      <header className="tc-hd">
        <span className="tc-av">{card.avatar ? <img src={card.avatar} alt="" crossOrigin="anonymous" /> : card.userName.charAt(0).toUpperCase()}</span>
        <div className="tc-who">
          <b>{card.userName}</b>
          <span className="tc-title">{card.title}</span>
          {card.titleLine && <em className="tc-sub">{card.titleLine}</em>}
        </div>
      </header>
      <div className="tc-top">
        {card.top3.map((top, i) => (
          <Cover key={top.pin} top={top} at={FAN[i]} />
        ))}
      </div>
      {rows > 0 && (
        <div className={`tc-grid tc-rows${rows}`}>
          {taste && <Box box={taste} wide={!crew} />}
          {crew && <Box box={crew} wide={!taste} />}
          {hype && <Box box={hype} wide />}
        </div>
      )}
      {card.style.length > 0 && (
        <section className="tc-sty">
          <div className="tc-k">Style</div>
          {card.style.map((item) => (
            <Style key={item.heading} item={item} />
          ))}
        </section>
      )}
      <footer className="tc-ft">AniDuel</footer>
    </article>
  )
}

function Cover({ top, at }: { top: CardTop; at: (typeof FAN)[number] }) {
  const style: CSSProperties = {
    left: at.left,
    top: at.top,
    transform: `rotate(${at.rotate}deg)`,
    background: top.coverColor ?? '#e6dcf7',
    color: inkOn(top.coverColor),
  }
  return (
    <a className="tc-tile" href={top.siteUrl || undefined} style={style} title={top.name}>
      {top.cover ? <img src={top.cover} alt={top.name} crossOrigin="anonymous" /> : <span className="tc-tt">{top.name}</span>}
      <span className="tc-pin">{top.pin}</span>
    </a>
  )
}

function Box({ box, wide }: { box: CardBox; wide: boolean }) {
  return (
    <section className={`tc-bx tc-${box.name}${wide ? ' tc-wide' : ''}`}>
      <div className="tc-k">
        {box.heading}
        {/* Versus the hype says it in its band's own line instead, as in the prototype. */}
        {!box.hype && <em className="tc-sub">{box.line}</em>}
      </div>
      {box.chips && (
        <div className="tc-chips">
          {box.chips.above.map((name) => (
            <span key={`a ${name}`} className="tc-chip">
              {name}
            </span>
          ))}
          {box.chips.below.map((name) => (
            <span key={`b ${name}`} className="tc-chip tc-below">
              {name}
            </span>
          ))}
        </div>
      )}
      {box.crew && <Crew crew={box.crew} />}
      {box.hype && <Hype hype={box.hype} />}
    </section>
  )
}

/**
 * Favourite crew as in the prototype: one line per person, the name in pink and the role faded after it. One or two
 * people get bigger lines, so the box looks as full as it does with three.
 */
function Crew({ crew }: { crew: CrewMember[] }) {
  return (
    <ul className={`tc-crw${crew.length < 3 ? ' tc-crw-few' : ''}`}>
      {crew.map((member) => (
        <li key={`${member.role} ${member.name}`}>
          <b>{member.name}</b> <span className="tc-role">{member.role}</span>
        </li>
      ))}
    </ul>
  )
}

/** Versus the hype: the band's label and line on the left; the meter, its two ends and the Hit that didn’t click on the right. */
function Hype({ hype }: { hype: HypeMeter }) {
  return (
    <div className="tc-hyr">
      <div>
        <b className="tc-band">{hype.label}</b>
        <em className="tc-sub">{hype.line}</em>
      </div>
      <div>
        <div className="tc-mt">
          <span className="tc-mk" style={{ left: `${hype.meter * 100}%` }} />
        </div>
        <div className="tc-ends">
          <span>Follows the crowd</span>
          <span>Own taste</span>
        </div>
        {hype.leastLikedHit && (
          <div className="tc-hit">
            Hit that didn’t click: <b>{hype.leastLikedHit.name}</b>
          </div>
        )}
      </div>
    </div>
  )
}

function Style({ item }: { item: StyleItem }) {
  return (
    <div className="tc-si">
      <b>{item.heading}</b>
      {item.value && <span>{item.value}</span>}
      <em className="tc-sub">{item.line}</em>
    </div>
  )
}
