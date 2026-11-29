import { contentJsonPath } from "@shared/content-catalog"
import type { PageDocument } from "@shared/content-catalog"
import type { SeoPage } from "@shared/seo"
import { readPageDocument } from "~/utils/page-document"

export function usePageDocument(page: SeoPage) {
  const [document, setDocument] = useState<PageDocument | undefined>(() => readPageDocument(page))
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    setFailed(false)
    if (document?.page === page) return
    const embedded = readPageDocument(page)
    if (embedded) {
      setDocument(embedded)
      return
    }
    const controller = new AbortController()
    fetch(contentJsonPath(page), { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error("Document unavailable")
      const data = await response.json() as PageDocument
      if (data.page !== page || !Array.isArray(data.sections) || !Array.isArray(data.faq)) throw new Error("Invalid document")
      setDocument(data)
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [page, document?.page])
  return { document: document?.page === page ? document : undefined, failed }
}
