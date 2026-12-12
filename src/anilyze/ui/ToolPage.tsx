// An AniLyze tool page in the layout picked in #89 for Top Studios (#92): a big search before a result (errors right
// under the field), then the result under a header with the search. Who is looked up and what the page says is decided
// by the tool's view (#91); the wording and each card's picture are the tool's.
import { useMemo, type FormEvent } from 'react'
import type { OnProgress, ToolLoad } from '../load.ts'
import { capital, type Tool } from '../tool.ts'
import type { ToolSession } from '../types.ts'
import { HowSureCard } from './HowSureCard.tsx'
import { NameField, PageHeader, SearchScreen } from './LookupParts.tsx'
import type { Picture } from './Picture.tsx'
import { ResultSection } from './ResultSection.tsx'
import type { CardPicture } from './resultView.ts'
import type { ToolView, ToolViewInput } from './toolView.ts'
import { useLookup } from './useLookup.ts'

type Props = {
  session: ToolSession
  tool: Tool
  /** Reads and ranks a user's list (`loadTopStudios`, …), telling `onProgress` how far it has got. */
  load: (session: ToolSession, userName: string, onProgress?: OnProgress) => Promise<ToolLoad>
  /** The tool's view over its load (`studiosView`, …). */
  view: (input: ToolViewInput) => ToolView
  /** Draws each card's picture. */
  Picture: Picture
  /** The cards' picture data, as the view made them (the cover of the title that lifts it most by default). */
  cardPicture?: CardPicture
}

export function ToolPage({ session, tool, load: loadList, view: toolView, Picture, cardPicture }: Props) {
  const { words } = tool
  const { search, own, load, typed, setTyped, lookUp, retry } = useLookup(session, loadList)
  // Memoised: the result's map packs its bubbles from the cards, which should only change with the lookup.
  const view = useMemo(() => toolView({ search, own, load }), [toolView, search, own, load])
  const name = typed ?? view.formName

  function submit(event: FormEvent) {
    event.preventDefault()
    const userName = name.trim()
    if (userName) lookUp(userName)
  }

  const { screen } = view
  const ownName = own.kind === 'known' ? own.name : null
  const error = screen.kind === 'search' ? screen.error : null
  const field = <NameField value={name} onChange={setTyped} error={error} autoFocus={screen.kind !== 'result'} />
  return (
    <>
      <PageHeader
        logo={
          <>
            Top <b>{capital(words.many)}</b>
          </>
        }
        links={view.crossLinks}
      >
        {screen.kind === 'result' && (
          <form className="st-hdr-form" onSubmit={submit} role="search">
            {field}
            <button type="submit" className="st-go">
              Show
            </button>
          </form>
        )}
      </PageHeader>
      {screen.kind === 'result' ? (
        <main className="st-wrap">
          <div className="st-who">
            <h1>
              {screen.userName}’s top {words.many}
            </h1>
            <span className="fine small">
              {screen.result.watchedCount} titles watched · {screen.result.ranked.length} {words.many} ranked
            </span>
          </div>
          <HowSureCard howSure={screen.howSure} tool={tool} />
          <ResultSection result={screen.result} cards={screen.cards} tool={tool} Picture={Picture} cardPicture={cardPicture} />
        </main>
      ) : (
        <SearchScreen
          state={screen}
          heading={`Whose top ${words.many}?`}
          intro={words.intro}
          reading={words.reading}
          field={field}
          onSubmit={submit}
          onRetry={load.kind === 'loaded' ? retry : null}
          ownName={ownName}
          onLookUpOwn={lookUp}
        />
      )}
    </>
  )
}
