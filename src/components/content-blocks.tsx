import { articleCatalog, blogCategories, sectionId } from "@shared/content-catalog"
import type { ArticleSlug, FaqItem, PageDocument } from "@shared/content-catalog"
import { useId } from "react"

export function Faq({ items }: { items: FaqItem[] }) {
  const id = useId()
  return (
    <section className="content-faq" aria-labelledby={id} lang="en">
      <h2 id={id}>Frequently asked questions</h2>
      {items.map(item => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </section>
  )
}

export function ArticleCards({ slugs }: { slugs: ArticleSlug[] }) {
  return (
    <ul className="article-grid">
      {slugs.map((slug) => {
        const article = articleCatalog[slug]
        return (
          <li key={slug}>
            <article className="guide-card">
              <p className="article-category"><a href={`/blog/category/${article.category}`}>{blogCategories[article.category].name}</a></p>
              <h2><a href={`/blog/${slug}`}>{article.title}</a></h2>
              <p>{article.description}</p>
              <a className="read-link" href={`/blog/${slug}`}>
                Read article
                <span className="sr-only">{`: ${article.title}`}</span>
                <span aria-hidden="true"> →</span>
              </a>
            </article>
          </li>
        )
      })}
    </ul>
  )
}

export function DocumentSections({ document }: { document: PageDocument }) {
  return (
    <>
      {document.sections.map(section => (
        <section className="information-section" key={section.heading} id={sectionId(section.heading)}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map(text => <p key={text}>{text}</p>)}
          {section.items && (section.ordered ? <ol>{section.items.map(item => <li key={item}>{item}</li>)}</ol> : <ul>{section.items.map(item => <li key={item}>{item}</li>)}</ul>)}
          {section.links && <ul className="content-links">{section.links.map(link => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul>}
        </section>
      ))}
    </>
  )
}

export function RelatedReading({ document }: { document: PageDocument }) {
  if (!document.related?.length) return null
  return (
    <aside className="related-reading" aria-label="Related reading">
      <h2>Keep exploring</h2>
      <ul>{document.related.map(link => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul>
    </aside>
  )
}
