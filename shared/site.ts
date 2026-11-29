// Public identity only. Never put credentials or private contact details here.
export const site = {
  name: "FeedVoyage",
  origin: "https://feedvoyage.com",
  description: "An independent reader for news, videos, music, games and recommendations from original sources.",
  repository: "https://github.com/v4088697-lab/newsnow",
  email: "v4088697@gmail.com",
  profiles: [],
}

export const informationPages = {
  about: {
    title: "About FeedVoyage",
    heading: "About FeedVoyage",
    description: "Learn how FeedVoyage brings together original sources and explains the scope of its recommendations.",
  },
  contact: {
    title: "Contact FeedVoyage",
    heading: "Contact and corrections",
    description: "Contact information and guidance for reporting source, attribution or website problems to FeedVoyage.",
  },
  terms: {
    title: "Terms of Service | FeedVoyage",
    heading: "Terms of service",
    description: "Read the terms for using FeedVoyage, original source links, editorial guides, recommendations and public agent tools.",
  },
  privacy: {
    title: "Privacy Policy | FeedVoyage",
    heading: "Privacy policy",
    description: "Understand FeedVoyage browser storage, optional account sync, technical logs, third-party links and advertising privacy choices.",
  },
  agents: {
    title: "Agent Access and Sources | FeedVoyage",
    heading: "Read FeedVoyage with an agent",
    description: "Discover FeedVoyage's Markdown pages, content-use signals, WebMCP tools and read-only MCP endpoint.",
  },
  faq: {
    title: "Frequently Asked Questions | FeedVoyage",
    heading: "Questions about FeedVoyage",
    description: "Find clear answers about sources, refresh timing, recommendations, followed lists, language settings and contacting FeedVoyage.",
  },
} as const

export type InformationPage = keyof typeof informationPages
export const informationLinks = [
  [
    "/about",
    "About",
  ],
  [
    "/contact",
    "Contact",
  ],
  [
    "/privacy",
    "Privacy Policy",
  ],
  [
    "/terms",
    "Terms of Service",
  ],
  [
    "/faq",
    "FAQ",
  ],
  [
    "/guides",
    "Guides",
  ],
  [
    "/blog",
    "Blog",
  ],
  [
    "/agents",
    "Agent access",
  ],
] as const
