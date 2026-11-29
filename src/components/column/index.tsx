import type { FixedColumnID } from "@shared/types"
import { localizedPageCopy, pageForPath } from "@shared/seo"
import { useLocation } from "@tanstack/react-router"
import { Suspense, lazy } from "react"
import { DocumentSections, Faq, RelatedReading } from "../content-blocks"
import { SourceGrid } from "./grid"
import { SourceDirectory } from "./source-directory"
import { currentColumnIDAtom } from "~/atoms"
import { useLocale } from "~/i18n"
import { usePageSeo } from "~/hooks/usePageSeo"
import { usePageDocument } from "~/hooks/usePageDocument"

const SortableGrid = lazy(() => import("./dnd").then(module => ({ default: module.Dnd })))

export function Column({ id }: { id: FixedColumnID }) {
  useOnReload()
  useSync()
  const { locale } = useLocale()
  const { pathname } = useLocation()
  const { document } = usePageDocument(pageForPath(pathname))
  const [currentColumnID, setCurrentColumnID] = useAtom(currentColumnIDAtom)
  useEffect(() => {
    setCurrentColumnID(id)
  }, [id, setCurrentColumnID])

  const page = usePageSeo(id, document)
  const copy = localizedPageCopy(page, locale)

  return (
    <>
      <section className="page-intro" aria-labelledby="page-heading">
        <h1 id="page-heading">{copy.heading}</h1>
        <p>{copy.description}</p>
      </section>
      {id === currentColumnID && (id === "focus"
        ? <Suspense fallback={<SourceGrid />}><SortableGrid /></Suspense>
        : <SourceGrid />)}
      <SourceDirectory page={page} />
      {document && (
        <div className="reader-help" lang="en">
          <DocumentSections document={document} />
          <Faq items={document.faq} />
          <RelatedReading document={document} />
        </div>
      )}
    </>
  )
}
