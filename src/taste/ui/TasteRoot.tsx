// The Taste Card page's two modes: one user's card (`?user=`), or Compare (`?user=&vs=`, #113). Moving between them
// loads the page afresh, so each mode keeps its own lookup; Back or Forward across them does the same.
import { useEffect, useState } from 'react'
import type { ToolSession } from '../../anilyze/types.ts'
import { ComparePage } from './ComparePage.tsx'
import { vsOf } from './compareView.ts'
import { TastePage } from './TastePage.tsx'

const isCompare = (search: string) => vsOf(search) !== null

export function TasteRoot({ session }: { session: ToolSession }) {
  const [compare] = useState(() => isCompare(window.location.search))
  useEffect(() => {
    const onPop = () => {
      if (isCompare(window.location.search) !== compare) window.location.reload()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [compare])
  return compare ? <ComparePage session={session} /> : <TastePage session={session} />
}
