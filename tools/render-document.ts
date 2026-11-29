import { articleCatalog, blogCategories, sectionId } from "../shared/content-catalog"
import type { FaqItem, PageDocument } from "../shared/content-catalog"
import { pageCopy } from "../shared/seo"
import type { SeoPage } from "../shared/seo"

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, value => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[value]!)

export function renderFaq(items: FaqItem[]) {
  return `<section class="content-faq" aria-labelledby="faq-heading" lang="en"><h2 id="faq-heading">Frequently asked questions</h2>${items.map(item => `<details><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join("")}</section>`
}

export function renderDocument(document: PageDocument, page: SeoPage, contentPage: boolean) {
  const e = escapeHtml
  const sections = document.sections.map(section => `<section class="information-section" id="${sectionId(section.heading)}"><h2>${e(section.heading)}</h2>${section.paragraphs.map(text => `<p>${e(text)}</p>`).join("")}${section.items ? `<${section.ordered ? "ol" : "ul"}>${section.items.map(item => `<li>${e(item)}</li>`).join("")}</${section.ordered ? "ol" : "ul"}>` : ""}${section.links ? `<ul class="content-links">${section.links.map(link => `<li><a href="${e(link.href)}">${e(link.label)}</a></li>`).join("")}</ul>` : ""}</section>`).join("")
  const cards = document.cards
    ? `<ul class="article-grid">${document.cards.map((slug) => {
      const item = articleCatalog[slug]
      return `<li><article class="guide-card"><p class="article-category"><a href="/blog/category/${item.category}">${blogCategories[item.category].name}</a></p><h2><a href="/blog/${slug}">${e(item.title)}</a></h2><p>${e(item.description)}</p><a class="read-link" href="/blog/${slug}">Read article<span class="sr-only">: ${e(item.title)}</span><span aria-hidden="true"> →</span></a></article></li>`
    }).join("")}</ul>`
    : ""
  const related = document.related?.length ? `<aside class="related-reading" aria-label="Related reading"><h2>Keep exploring</h2><ul>${document.related.map(link => `<li><a href="${e(link.href)}">${e(link.label)}</a></li>`).join("")}</ul></aside>` : ""
  const article = page.startsWith("blog/") && !page.startsWith("blog/category/")
  const toc = article ? `<nav class="article-toc" aria-label="On this page"><p>On this page</p><ul>${document.sections.map(section => `<li><a href="#${sectionId(section.heading)}">${e(section.heading)}</a></li>`).join("")}</ul></nav>` : ""
  const categories = page === "blog" || page.startsWith("blog/category/") ? `<nav class="category-navigation" aria-label="Blog categories"><a href="/blog">All articles</a>${Object.entries(blogCategories).map(([id, category]) => `<a href="/blog/category/${id}">${category.name}</a>`).join("")}</nav>` : ""
  const intro = contentPage ? `<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span>${page.startsWith("blog/") ? `<a href="/blog">Blog</a><span aria-hidden="true">/</span>` : ""}${document.category && article ? `<a href="/blog/category/${document.category}">${blogCategories[document.category].name}</a><span aria-hidden="true">/</span>` : ""}<span aria-current="page">${e(pageCopy[page].heading)}</span></nav><header class="content-intro"><h1>${e(pageCopy[page].heading)}</h1><p>${e(pageCopy[page].description)}</p><p class="content-byline">${article ? "By FeedVoyage · " : ""}Updated <time datetime="${document.updated}">${new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${document.updated}T00:00:00Z`))}</time></p></header>` : ""
  return `<div class="${contentPage ? `content-page ${document.cards ? "content-listing" : "content-prose"}` : "reader-help"}" lang="en">${intro}${categories}${document.note ? `<p class="content-note">${e(document.note)}</p>` : ""}${toc}${sections}${cards}${renderFaq(document.faq)}${related}${contentPage ? `<p class="reader-return"><a href="/c/hottest">Open the reader →</a></p>` : ""}</div>`
}
