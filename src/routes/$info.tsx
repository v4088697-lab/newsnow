import { createFileRoute, notFound } from "@tanstack/react-router"
import { informationPages, site } from "@shared/site"
import type { InformationPage } from "@shared/site"
import { usePageSeo } from "~/hooks/usePageSeo"

export const Route = createFileRoute("/$info")({
  beforeLoad: ({ params }) => {
    if (!Object.prototype.hasOwnProperty.call(informationPages, params.info)) throw notFound()
  },
  component: Information,
})

function Information() {
  const { info } = Route.useParams()
  const key = info as InformationPage
  const page = informationPages[key]
  usePageSeo(key)
  return (
    <article className="information-page" lang="en">
      <header className="page-intro">
        <h1>{page.heading}</h1>
        <p>{page.description}</p>
      </header>
      {page.sections.map(section => (
        <section className="information-section" key={section.heading}>
          <h2>{section.heading}</h2>
          <p>{section.text}</p>
        </section>
      ))}
      {key === "contact" && (site.email ? <p><a href={`mailto:${site.email}`}>{site.email}</a></p> : <p>Email support is not currently available. For corrections to an article, contact the original publisher through its website.</p>)}
      {key === "agents" && (
        <p>
          <a href="/llms.txt">Agent guide</a>
          {" · "}
          <a href="/index.md">Homepage Markdown</a>
          {" · "}
          <a href="/.well-known/mcp/server-card.json">MCP server card</a>
        </p>
      )}
      <p><a href="/">Back to the reader</a></p>
    </article>
  )
}
