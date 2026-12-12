// The Taste Card page: the AniLyze search (shared with the tools), then the user's card in the Pastel look (#106),
// scaled to fit its column, with the line inviting a short list to score more beside it. What it shows is decided by
// tasteView.
import { useMemo, useRef, type FormEvent } from 'react'
import type { ToolSession } from '../../anilyze/types.ts'
import { NameField, PageHeader, SearchScreen } from '../../anilyze/ui/LookupParts.tsx'
import { useLookup } from '../../anilyze/ui/useLookup.ts'
import { loadTasteCard } from '../loadTasteCard.ts'
import { TASTE_CARD } from '../tool.ts'
import { CompareWith } from './ComparePage.tsx'
import { SaveButton } from './SaveButton.tsx'
import { CardFrame } from './TasteCard.tsx'
import { tasteView } from './tasteView.ts'
import './taste.css'

export function TastePage({ session }: { session: ToolSession }) {
  const { search, own, load, typed, setTyped, lookUp, retry } = useLookup(session, loadTasteCard)
  const view = useMemo(() => tasteView({ search, own, load }), [search, own, load])
  const name = typed ?? view.formName
  const cardRef = useRef<HTMLElement>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    const userName = name.trim()
    if (userName) lookUp(userName)
  }

  const { screen } = view
  const error = screen.kind === 'search' ? screen.error : null
  const field = <NameField value={name} onChange={setTyped} error={error} autoFocus={screen.kind !== 'card'} />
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
        {screen.kind === 'card' && (
          <form className="st-hdr-form" onSubmit={submit} role="search">
            {field}
            <button type="submit" className="st-go">
              Show
            </button>
          </form>
        )}
      </PageHeader>
      {screen.kind === 'card' ? (
        <main className="st-wrap tc-wrap">
          <h1 className="tc-h1">{screen.card.userName}’s Taste Card</h1>
          <CardFrame card={screen.card} cardRef={cardRef} />
          <SaveButton key={screen.card.userName} card={cardRef} userName={screen.card.userName} />
          {screen.scoreMore && <p className="tc-more">{screen.scoreMore}</p>}
          <CompareWith key={screen.card.userName} userName={screen.card.userName} />
        </main>
      ) : (
        <SearchScreen
          state={screen}
          heading="Whose Taste Card?"
          intro={TASTE_CARD.intro}
          reading={TASTE_CARD.reading}
          field={field}
          onSubmit={submit}
          onRetry={load.kind === 'loaded' ? retry : null}
          ownName={own.kind === 'known' ? own.name : null}
          onLookUpOwn={lookUp}
        />
      )}
    </>
  )
}
