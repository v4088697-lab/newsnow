import { useLocation } from "@tanstack/react-router"
import { articleCatalog, blogCategories, sectionId } from "@shared/content-catalog"
import type { ArticleSlug } from "@shared/content-catalog"
import { canonicalPath, pageCopy, pageForPath } from "@shared/seo"
import { ArticleCards, DocumentSections, Faq, RelatedReading } from "./content-blocks"
import { usePageSeo } from "~/hooks/usePageSeo"
import { usePageDocument } from "~/hooks/usePageDocument"

export function ContentPage() {
  const { pathname } = useLocation()
  const page = pageForPath(pathname)
  const copy = pageCopy[page]
  const { document, failed } = usePageDocument(page)
  usePageSeo(page, document)
  const article = page.startsWith("blog/") ? articleCatalog[page.slice(5) as ArticleSlug] : undefined
  const listing = !!document?.cards
  return (
    <div className={`content-page ${listing ? "content-listing" : "content-prose"}`} lang="en">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span aria-hidden="true">/</span>
        {page.startsWith("blog/") && (
          <>
            <a href="/blog">Blog</a>
            <span aria-hidden="true">/</span>
          </>
        )}
        {article && (
          <>
            <a href={`/blog/category/${article.category}`}>{blogCategories[article.category].name}</a>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span aria-current="page">{copy.heading}</span>
      </nav>
      <header className="content-intro">
        <h1>{copy.heading}</h1>
        <p>{copy.description}</p>
        {document && (
          <p className="content-byline">
            {article ? "By FeedVoyage · " : ""}
            Updated
            {" "}
            <time dateTime={document.updated}>{new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${document.updated}T00:00:00Z`))}</time>
          </p>
        )}
      </header>
      {(page === "blog" || page.startsWith("blog/category/")) && (
        <nav className="category-navigation" aria-label="Blog categories">
          <a href="/blog" aria-current={page === "blog" ? "page" : undefined}>All articles</a>
          {Object.entries(blogCategories).map(([id, category]) => <a key={id} href={`/blog/category/${id}`} aria-current={canonicalPath(page) === `/blog/category/${id}` ? "page" : undefined}>{category.name}</a>)}
        </nav>
      )}
      {document && (
        <>
          {document.note && <p className="content-note">{document.note}</p>}
          {article && (
            <nav className="article-toc" aria-label="On this page">
              <p>On this page</p>
              <ul>{document.sections.map(section => <li key={section.heading}><a href={`#${sectionId(section.heading)}`}>{section.heading}</a></li>)}</ul>
            </nav>
          )}
          <article className="editorial-article"><DocumentSections document={document} /></article>
          {document.cards && <ArticleCards slugs={document.cards} />}
          <Faq items={document.faq} />
          <RelatedReading document={document} />
        </>
      )}
      {!document && <p role="status">{failed ? "This document could not be loaded. Reload this page to try again." : "Loading article…"}</p>}
      <p className="reader-return">
        <a href="/c/hottest">
          Open the reader
          <span aria-hidden="true"> →</span>
        </a>
      </p>
    </div>
  )
}
