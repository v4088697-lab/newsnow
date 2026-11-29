import { createFileRoute } from "@tanstack/react-router"
import { focusSourcesAtom } from "~/atoms"
import { LazyColumn } from "~/components/column/lazy"

export const Route = createFileRoute("/")({
  component: IndexComponent,
})

function IndexComponent() {
  const focusSources = useAtomValue(focusSourcesAtom)
  const id = useMemo(() => focusSources.length ? "focus" : "hottest", [])
  return <LazyColumn id={id} />
}
