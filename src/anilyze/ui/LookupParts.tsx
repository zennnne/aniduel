// The parts every AniLyze page shares around its result (the tools and Taste Card): the dark header with the way back
// to AniLyze and the links to the other tools, the username field, and the big search shown before a result, with the
// reason a name couldn't be read right under the field.
import type { FormEvent, ReactNode } from 'react'
import { sitePage } from '../../sitePages.ts'
import { Mochi } from './Bits.tsx'
import type { FailureMessage, HeaderLink } from './toolView.ts'

/** The dark header: the page's logo, "← AniLyze", the other tools, and (beside a result) the search form. */
export function PageHeader({ logo, links, children }: { logo: ReactNode; links: readonly HeaderLink[]; children?: ReactNode }) {
  return (
    <header className="st-hdr">
      <span className="st-logo">
        <Mochi size={34} />
        {logo}
      </span>
      <a className="st-back" href={sitePage('anilyze')}>
        ← AniLyze
      </a>
      {links.map((link) => (
        <a key={link.href} className="st-xl" href={link.href}>
          {link.text}
        </a>
      ))}
      {children}
    </header>
  )
}

type FieldProps = {
  value: string
  onChange: (value: string) => void
  /** The reason the last name couldn't be read, which the field points to. */
  error: FailureMessage | null
  autoFocus: boolean
}

export function NameField({ value, onChange, error, autoFocus }: FieldProps) {
  return (
    <input
      aria-label="AniList username"
      placeholder="AniList username"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={error !== null}
      aria-describedby={error ? 'st-error' : undefined}
      autoFocus={autoFocus}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
    />
  )
}

/** The search before a result: waiting for a name, reading one, or saying why it couldn't be read. */
export type SearchState =
  | { kind: 'search'; error: FailureMessage | null }
  | { kind: 'loading'; userName: string; progress: string }

type SearchProps = {
  state: SearchState
  /** The heading before a lookup: "Whose top studios?". */
  heading: string
  /** The line under the field before a lookup, and while one reads. */
  intro: string
  reading: string
  field: ReactNode
  onSubmit: (event: FormEvent) => void
  /** Offered under a failure that may pass. */
  onRetry: (() => void) | null
  /** The logged-in user's own name, offered as a one-tap lookup. */
  ownName: string | null
  onLookUpOwn: (name: string) => void
}

export function SearchScreen({ state, heading, intro, reading, field, onSubmit, onRetry, ownName, onLookUpOwn }: SearchProps) {
  const error = state.kind === 'search' ? state.error : null
  return (
    <main className="st-wrap st-search">
      <Mochi size={90} face={error ? 'sad' : 'ok'} className={state.kind === 'loading' ? 'bob' : undefined} />
      <h1>{state.kind === 'loading' ? `Reading ${state.userName}’s list…` : heading}</h1>
      <form className="st-hero" onSubmit={onSubmit} role="search">
        {field}
        <button type="submit" className="st-go" disabled={state.kind === 'loading'} aria-label={state.kind === 'loading' ? 'Loading' : undefined}>
          {state.kind === 'loading' ? <span className="st-spin" /> : 'Show'}
        </button>
      </form>
      {error ? (
        <div className="st-errline" id="st-error" role="alert">
          <p>
            <b>{error.title}</b> {error.body}
          </p>
          {error.retry && onRetry && (
            <button type="button" className="st-link" onClick={onRetry}>
              Try again
            </button>
          )}
        </div>
      ) : (
        <>
          {state.kind === 'loading' && (
            <p className="st-progress" role="status">
              {state.progress}
            </p>
          )}
          <p className="fine st-intro" aria-live="polite">
            {state.kind === 'loading' ? reading : intro}
          </p>
        </>
      )}
      {state.kind === 'search' && ownName && (
        <div className="st-try">
          <span className="fine small">Logged in to AniDuel!?</span>
          <button type="button" onClick={() => onLookUpOwn(ownName)}>
            {ownName} (you)
          </button>
        </div>
      )}
    </main>
  )
}
