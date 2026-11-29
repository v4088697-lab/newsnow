import type { PageDocument } from "@shared/content-catalog"

export function readPageDocument(page: string): PageDocument | undefined {
  try {
    const value = JSON.parse(document.getElementById("page-document")?.textContent ?? "null") as PageDocument | null
    if (value?.page === page && Array.isArray(value.sections) && Array.isArray(value.faq)) return value
  } catch { /* A failed enhancement must leave ordinary page navigation available. */ }
}
