"use client"

import { type RequestForQueries, useConvex, useQueries } from "convex/react"
import { useEffect, useMemo } from "react"

import { api } from "@/convex/_generated/api"
import { isStorageFull } from "@/convex/lib/storage"

/**
 * What the account keeps, in bytes: undefined until it is known, and "failed"
 * when the account will not say. An account from before there was a count is
 * counted the first time this asks, and is undefined until that is done.
 */
export function useStorage(signedIn: boolean): number | "failed" | undefined {
  const convex = useConvex()
  // Unlike `useQuery` this hands a fault back instead of throwing it.
  const { storage } = useQueries(
    useMemo(() => {
      const wanted: RequestForQueries = {}
      if (signedIn) wanted.storage = { query: api.storage.usage, args: {} }
      return wanted
    }, [signedIn])
  ) as { storage?: { bytes: number; counted: boolean } | null | Error }

  const usage = storage instanceof Error ? undefined : storage
  const uncounted = usage?.counted === false
  useEffect(() => {
    // A count that could not be asked for is asked for on the next visit.
    if (uncounted) void convex.mutation(api.storage.count, {}).catch(() => {})
  }, [convex, uncounted])

  if (storage instanceof Error) return "failed"
  if (!usage) return undefined
  // What is already too much is known to be so before the rest is added.
  return usage.counted || isStorageFull(usage.bytes) ? usage.bytes : undefined
}
