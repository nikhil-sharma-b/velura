"use client"

import {
  type RequestForQueries,
  useConvexConnectionState,
  useQueries,
} from "convex/react"
import { useEffect, useMemo, useState } from "react"

import { api } from "@/convex/_generated/api"
import type { Doc } from "@/convex/_generated/dataModel"
import { useOnline } from "@/hooks/use-online"

/** How long the account may take to be reached before that counts as failed. */
const REACH_MS = 10_000

/**
 * The artist's documents, newest edit first: undefined while they load, and
 * "failed" when the account refuses or cannot be reached. It goes on trying to
 * be reached by itself, so they may still come after that.
 *
 * For one try. A component that starts over with a new `key` asks again.
 */
export function useDocuments(
  signedIn: boolean
): Doc<"documents">[] | "failed" | undefined {
  // Unlike `useQuery` this hands a fault back instead of throwing it.
  const { documents } = useQueries(
    useMemo(() => {
      const wanted: RequestForQueries = {}
      if (signedIn) wanted.documents = { query: api.documents.list, args: {} }
      return wanted
    }, [signedIn])
  ) as { documents?: Doc<"documents">[] | Error }
  const online = useOnline()
  const { isWebSocketConnected } = useConvexConnectionState()
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), REACH_MS)
    return () => clearTimeout(timer)
  }, [])

  if (documents instanceof Error) return "failed"
  if (documents) return documents
  return !online || (waited && !isWebSocketConnected) ? "failed" : undefined
}
