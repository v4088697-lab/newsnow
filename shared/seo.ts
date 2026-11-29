import { metadata } from "./metadata"
import { sources } from "./sources"
import type { FixedColumnID } from "./types"
import { translate } from "./i18n"
import type { Locale } from "./i18n"
import { informationPages, site } from "./site"
import { articleCatalog, blogCategories, editorialPages } from "./content-catalog"
import type { ArticleSlug, PageDocument } from "./content-catalog"

export const pageCopy = {
  ...informationPages,
  ...editorialPages,
  home: {
    title: "News, Videos, Music & Game Recommendations | FeedVoyage",
    heading: "News and recommendations, in one place",
    description: "Explore news, videos, visual inspiration, rising songs and game guides from original sources. Follow your interests with NewsNow's simple, multilingual reader.",
  },
  hottest: {
    title: "Trending News & Recommendations | FeedVoyage",
    heading: "Trending news and recommendations",
    description: "Discover trending headlines, videos, music and game recommendations. Compare sources, explore weekly picks and open original stories with NewsNow.",
  },
  realtime: {
    title: "Latest News & Live Updates | FeedVoyage",
    heading: "Latest news and live updates",
    description: "Read recent headlines and updates from international news, technology and finance sources in one place. Open original reporting and follow the sources you trust.",
  },
  updated: {
    title: "New Sources & Weekly Picks | FeedVoyage",
    heading: "New sources and weekly recommendations",
    description: "Explore NewsNow's added sources: weekly video and image picks, rising songs, game guides, shopping and international news. Each card explains its recommendation scope.",
  },
  focus: {
    title: "Your Followed Sources | FeedVoyage",
    heading: "Your followed sources",
    description: "Build your personal NewsNow reading list. Follow news, video, music and game sources, then arrange them in the order you prefer.",
  },
  notFound: {
    title: "Page Not Found | FeedVoyage",
    heading: "Page not found",
    description: "This page is unavailable. Browse NewsNow's news and recommendation sources or return to the home page.",
  },
} as const
export type SeoPage = keyof typeof pageCopy
export function localizedPageCopy(page: SeoPage, locale: Locale) {
  const copy = pageCopy[page]
  if (locale === "en" || isContentPage(page)) return copy
  const heading = translate(locale, copy.heading)
  const description = `${heading}. ${translate(locale, "Read news, explore videos, music and game guides, and follow original sources in one simple reader.")}`
  return { heading, description, title: `${heading} | FeedVoyage` }
}
export const publicPaths = ["/", "/c/hottest", "/c/realtime", "/c/updated"] as const

export function pageForPath(pathname: string): SeoPage {
  const path = pathname.replace(/\/+$/, "") || "/"
  if (path === "/") return "home"
  if (Object.prototype.hasOwnProperty.call(informationPages, path.slice(1))) return path.slice(1) as SeoPage
  if (Object.prototype.hasOwnProperty.call(editorialPages, path.slice(1))) return path.slice(1) as SeoPage
  const column = path.startsWith("/c/") ? path.slice(3) : ""
  return ["hottest", "realtime", "updated", "focus"].includes(column) ? column as FixedColumnID : "notFound"
}

export function siteOrigin(value?: string) {
  const url = new URL(value || site.origin)
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== "/") throw new Error("SITE_URL must be a public http(s) origin without a path, query or credentials")
  if (/^(?:localhost|127\.|0\.0\.0\.0|\[::1\])/.test(url.hostname)) throw new Error("SITE_URL must use the real public domain")
  return url.origin
}

export function canonicalPath(page: SeoPage) {
  if (isContentPage(page)) return `/${page}`
  return page === "home" || page === "hottest" ? "/" : `/c/${page}`
}

export const indexablePaths = [...publicPaths.filter(path => path !== "/c/hottest"), ...Object.keys(informationPages).map(page => `/${page}`), ...Object.keys(editorialPages).map(page => `/${page}`)]

export function isContentPage(page: SeoPage) {
  return page in informationPages || page in editorialPages
}

export function pageSchema(page: SeoPage, origin = site.origin, locale = "en", document?: PageDocument): { "@context": string, "@graph": Record<string, unknown>[] } {
  const contentLanguage = isContentPage(page) ? "en" : locale
  const url = `${origin}${canonicalPath(page)}`
  const copy = pageCopy[page]
  const article = page.startsWith("blog/") ? articleCatalog[page.slice(5) as ArticleSlug] : undefined
  const type = article ? "BlogPosting" : page === "blog" ? "Blog" : page === "faq" ? "FAQPage" : page === "about" ? "AboutPage" : page === "contact" ? "ContactPage" : page in informationPages ? "WebPage" : "CollectionPage"
  const questions = document?.faq.map(item => ({ "@type": "Question", "name": item.question, "acceptedAnswer": { "@type": "Answer", "text": item.answer } })) ?? []
  const crumbs = [{ "@type": "ListItem", "position": 1, "name": "Home", "item": `${origin}/` }]
  if (page.startsWith("blog/")) crumbs.push({ "@type": "ListItem", "position": 2, "name": "Blog", "item": `${origin}/blog` })
  if (article) crumbs.push({ "@type": "ListItem", "position": 3, "name": blogCategories[article.category].name, "item": `${origin}/blog/category/${article.category}` })
  if (page !== "home") crumbs.push({ "@type": "ListItem", "position": crumbs.length + 1, "name": copy.heading, "item": url })
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${origin}/#organization`, "name": site.name, "url": `${origin}/`, "description": site.description, "logo": `${origin}/icon.svg`, ...(site.profiles.length ? { sameAs: site.profiles } : {}), ...(site.email ? { email: site.email, contactPoint: { "@type": "ContactPoint", "contactType": "customer support", "email": site.email, "url": `${origin}/contact` } } : {}) },
      { "@type": "WebSite", "@id": `${origin}/#website`, "url": `${origin}/`, "name": site.name, "description": site.description, "publisher": { "@id": `${origin}/#organization` }, "sameAs": [site.repository], "inLanguage": "en" },
      { "@type": type, "@id": `${url}#webpage`, url, "name": copy.title, "description": copy.description, "inLanguage": contentLanguage, "isPartOf": { "@id": `${origin}/#website` }, "publisher": { "@id": `${origin}/#organization` }, ...(article ? { headline: article.title, author: { "@id": `${origin}/#organization` }, datePublished: document?.updated, dateModified: document?.updated, articleSection: blogCategories[article.category].name, mainEntityOfPage: url } : {}), ...(pageSources(page).length ? { mainEntity: { "@id": `${url}#sources` } } : {}), ...(questions.length ? page === "faq" ? { mainEntity: questions } : { hasPart: { "@id": `${url}#faq` } } : {}), "breadcrumb": { "@id": `${url}#breadcrumbs` } },
      { "@type": "BreadcrumbList", "@id": `${url}#breadcrumbs`, "itemListElement": crumbs },
      ...(questions.length && page !== "faq" ? [{ "@type": "FAQPage", "@id": `${url}#faq`, "mainEntity": questions, "isPartOf": { "@id": `${url}#webpage` } }] : []),
      ...(document?.cards ? [{ "@type": "ItemList", "@id": `${url}#articles`, "name": copy.heading, "itemListElement": document.cards.map((slug, index) => ({ "@type": "ListItem", "position": index + 1, "name": articleCatalog[slug].title, "url": `${origin}/blog/${slug}` })) }] : []),
      ...(pageSources(page).length ? [{ "@type": "ItemList", "@id": `${url}#sources`, "name": "Source directory", "itemListElement": pageSources(page).map((id, index) => ({ "@type": "ListItem", "position": index + 1, "name": sources[id].name, "url": sources[id].home })) }] : []),
    ],
  }
}

export function pageSources(page: SeoPage) {
  const column = page === "home" ? "hottest" : page
  return column in metadata ? metadata[column as FixedColumnID].sources.filter(id => sources[id] && !sources[id].redirect) : []
}

export function pageRobots(page: SeoPage) {
  return page === "focus" || page === "notFound" ? "noindex, follow" : "index, follow, max-image-preview:large"
}
