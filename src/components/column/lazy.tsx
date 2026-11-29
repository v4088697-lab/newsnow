import { Suspense, lazy } from "react"
import type { FixedColumnID } from "@shared/types"

const Reader = lazy(() => import("./index").then(module => ({ default: module.Column })))

export function LazyColumn({ id }: { id: FixedColumnID }) {
  return <Suspense fallback={<p role="status">Loading reader…</p>}><Reader id={id} /></Suspense>
}
