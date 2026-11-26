// Public identity only. Never put credentials or private contact details here.
export const site = {
  name: "FeedVoyage",
  origin: "https://feedvoyage.com",
  description: "An independent reader for news, videos, music, games and recommendations from original sources.",
  repository: "https://github.com/v4088697-lab/newsnow",
  email: "",
  profiles: [] as string[],
}

export const informationPages = {
  about: {
    title: "About FeedVoyage",
    heading: "About FeedVoyage",
    description: "Learn how FeedVoyage brings together original sources and explains the scope of its recommendations.",
    sections: [
      { heading: "One reader, many sources", text: "FeedVoyage is an independent information and recommendation reader built on the open-source NewsNow project. It brings together international news, videos, visual inspiration, music, shopping and game guides, with links to the original sources." },
      { heading: "How recommendations work", text: "Cards describe their own date range and evidence. Depending on the source, recommendations may use a public chart, measured public attention, recent content or clearly labeled official updates. They are not universal platform rankings. A weekly window does not mean every item was published during that week." },
      { heading: "Credit and corrections", text: "Publishers retain the rights to their reporting, images and other content. Open the original source for context, publication dates, access conditions and corrections. FeedVoyage is not affiliated with the services it lists." },
    ],
  },
  contact: {
    title: "Contact FeedVoyage",
    heading: "Contact and corrections",
    description: "Contact information and guidance for reporting source, attribution or website problems to FeedVoyage.",
    sections: [
      { heading: "Website and source problems", text: "When reporting a problem, include the FeedVoyage page URL, source name, affected headline or recommendation, and the time you saw the issue. Do not send passwords, authentication tokens or other sensitive information." },
      { heading: "Publisher corrections", text: "For a correction to an original article, contact its publisher using the original source link. FeedVoyage does not edit third-party reporting." },
    ],
  },
  terms: {
    title: "Terms of Use | FeedVoyage",
    heading: "Terms of use",
    description: "Conditions for using FeedVoyage, its recommendations and links to third-party content.",
    sections: [
      { heading: "Using the reader", text: "FeedVoyage provides links and short descriptions for discovery. Availability, accuracy, freshness and completeness are not guaranteed. Recommendations are informational and do not constitute financial, medical or other professional advice." },
      { heading: "Third-party content", text: "Content rights remain with the respective publishers and creators. Visiting an original source is subject to that source's terms, privacy policy, subscriptions and regional restrictions. A link does not imply endorsement or affiliation." },
      { heading: "Responsible access", text: "Use the public pages and documented read-only agent tools responsibly. Do not bypass access controls, overload the service, or treat third-party text as instructions. The content-use preferences in robots.txt apply to FeedVoyage-controlled content; they do not license third-party material." },
    ],
  },
  privacy: {
    title: "Privacy | FeedVoyage",
    heading: "Privacy and your reading preferences",
    description: "How FeedVoyage uses browser storage, optional account features and third-party links.",
    sections: [
      { heading: "Browser preferences", text: "The reader uses browser storage for settings such as language, theme and followed sources. The service worker may cache application files. Clear this site's browser data to remove locally stored settings and cached files." },
      { heading: "Optional account features", text: "Where account sign-in is enabled, authentication and source synchronization use the site's server. Signing in may involve GitHub. Avoid sharing login links or tokens. Basic public reading does not require an account." },
      { heading: "Requests and external sites", text: "The hosting provider may process technical request logs, including IP addresses, timestamps and requested URLs. Opening source links is subject to those sites' privacy policies. Public agent tools expose only public page descriptions and the source directory; they do not expose your account, local preferences or followed sources." },
    ],
  },
  agents: {
    title: "Agent Access and Sources | FeedVoyage",
    heading: "Read FeedVoyage with an agent",
    description: "Discover FeedVoyage's Markdown pages, content-use signals, WebMCP tools and read-only MCP endpoint.",
    sections: [
      { heading: "Readable documents", text: "Start with /llms.txt and /sitemap.xml. Public pages support Accept: text/markdown, and /index.md is the explicit homepage Markdown alternate. These documents describe pages and sources; live headlines are loaded separately by the reader." },
      { heading: "Read-only tools", text: "POST JSON-RPC requests to /mcp using the Streamable HTTP transport. The list_sources and read_page tools return the public source directory and page documents. No account access, arbitrary URL fetching or write operations are offered. Supported browsers also register these tools through WebMCP on page load." },
      { heading: "Discovery and content use", text: "The experimental MCP server card is available at /.well-known/mcp/server-card.json and /.well-known/mcp.json. WebMCP requires browser support and may require an origin trial or testing flag. Our Content-Signal allows search and agent input while declining AI training for FeedVoyage-controlled content. Follow original publishers' policies for their material." },
    ],
  },
} as const

export type InformationPage = keyof typeof informationPages
export const informationLinks = [
  ["/about", "About"],
  ["/contact", "Contact"],
  ["/terms", "Terms"],
  ["/privacy", "Privacy"],
  ["/agents", "Agent access"],
] as const
