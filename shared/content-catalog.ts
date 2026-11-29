export interface PageMeta {
  title: string
  heading: string
  description: string
}
export const contentDate = "2026-11-29"

export const blogCategories = {
  "getting-started": { name: "Getting started", description: "Learn the reader, choose useful sources and understand recommendation labels." },
  "practical-tutorials": { name: "Practical tutorials", description: "Step-by-step reading workflows you can repeat with real sources." },
  "deep-dives": { name: "Deep dives", description: "Understand freshness, ranking evidence, source diversity and responsible discovery." },
  "case-studies": { name: "Worked examples", description: "Illustrative reading exercises with decisions and checks you can reproduce." },
  "use-cases": { name: "Use cases", description: "Adapt a source-based reader for study, research and a calmer daily routine." },
} as const
export type CategoryId = keyof typeof blogCategories

export const articleCatalog = {
  "your-first-reading-session": { category: "getting-started", title: "Your first focused reading session", description: "Start with one question, choose a few sources and follow original reporting without turning a reading session into endless scrolling." },
  "build-a-followed-source-list": { category: "getting-started", title: "Build a source list you will actually use", description: "Choose a small mix of publishers, follow their cards and arrange a useful reading list while understanding browser storage and optional sync." },
  "understand-weekly-recommendations": { category: "getting-started", title: "What a weekly recommendation really means", description: "Read seven-day windows, popularity labels and official-update fallbacks correctly before comparing videos, songs or streaming programs." },
  "compare-a-breaking-news-story": { category: "practical-tutorials", title: "Compare a developing story across sources", description: "Check timestamps, distinguish independent reporting from repeated coverage and record what remains uncertain in a changing news story." },
  "make-a-weekly-discovery-shortlist": { category: "practical-tutorials", title: "Make a useful weekly discovery shortlist", description: "Turn video, music and game recommendations into a short set of things to explore, with availability and evidence checks." },
  "share-and-revisit-a-reading-route": { category: "practical-tutorials", title: "Share a reading route and return to it", description: "Use source links, browser bookmarks, Share and installation options without confusing a shared page with a frozen news snapshot." },
  "freshness-is-not-publication-time": { category: "deep-dives", title: "Freshness is more than an updated timestamp", description: "Separate fetch time, publication time and recommendation windows to understand what a refreshed card does and does not tell you." },
  "popularity-attention-and-rankings": { category: "deep-dives", title: "Popularity, public attention and rankings", description: "Understand the limits of platform charts, public-attention growth, discovery lists and official updates before treating them as comparable evidence." },
  "source-diversity-without-overload": { category: "deep-dives", title: "Source diversity without information overload", description: "Build coverage by reporting role and perspective rather than collecting more cards that repeat the same underlying account." },
  "a-morning-world-news-brief": { category: "case-studies", title: "Worked example: a morning world-news brief", description: "An illustrative process for creating a concise, attributed brief from three sources, with explicit uncertainty and a sensible stopping rule." },
  "a-game-release-research-session": { category: "case-studies", title: "Worked example: researching a game release", description: "Combine game recommendations and walkthrough sources while separating release facts, guide versions, spoilers and personal suitability." },
  "a-weekend-watchlist-with-evidence": { category: "case-studies", title: "Worked example: an evidence-aware watchlist", description: "Build a small streaming shortlist using recommendation scope, date windows and regional availability rather than assuming a universal top ten." },
  "reading-for-study-and-language-practice": { category: "use-cases", title: "Use a reader for study and language practice", description: "Practice reading with a bounded topic, original-language reporting and your own notes while keeping interface translation separate from source text." },
  "discovery-for-creators-and-researchers": { category: "use-cases", title: "Discovery for creators and researchers", description: "Use recommendation cards to find research leads, verify original sources and build an attributed idea log without copying other creators." },
  "a-low-distraction-mobile-reading-routine": { category: "use-cases", title: "A calmer mobile reading routine", description: "Set up a small followed list, a time-bounded session and a reliable way back to original sources on your phone." },
} as const
export type ArticleSlug = keyof typeof articleCatalog
export type EditorialPage = "blog" | "guides" | `blog/${ArticleSlug}` | `blog/category/${CategoryId}`

export const editorialPages = Object.fromEntries([
  ["blog", { title: "Reading Guides & Insights | FeedVoyage Blog", heading: "Read with more context", description: "Original guides to focused news reading, source comparison, weekly discovery and better information habits. Explore five practical topic collections." }],
  ["guides", { title: "How to Use FeedVoyage | Step-by-Step Guides", heading: "A useful place to start", description: "Learn to choose sources, build a followed list, interpret recommendations and compare original reporting with these FeedVoyage tutorials." }],
  ...Object.entries(blogCategories).map(([id, category]) => [`blog/category/${id}`, { title: `${category.name} | FeedVoyage Blog`, heading: category.name, description: category.description }]),
  ...Object.entries(articleCatalog).map(([slug, article]) => [`blog/${slug}`, { title: `${article.title} | FeedVoyage`, heading: article.title, description: article.description }]),
]) as Record<EditorialPage, PageMeta>

export interface FaqItem {
  question: string
  answer: string
}
export interface ContentLink {
  href: string
  label: string
}
export interface ContentSection {
  heading: string
  paragraphs: string[]
  items?: string[]
  ordered?: boolean
  links?: ContentLink[]
}
export interface ArticleBody {
  sections: ContentSection[]
  faq: FaqItem[]
}
export interface PageDocument extends ArticleBody {
  page: string
  updated: string
  category?: CategoryId
  cards?: ArticleSlug[]
  related?: ContentLink[]
  note?: string
}

export function sectionId(heading: string) {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

export function contentJsonPath(page: string) {
  return `/_content/${page === "home" ? "index" : page}.json`
}
