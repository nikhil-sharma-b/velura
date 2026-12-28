import type { OptimisticUpdate } from "convex/browser"

import { api } from "@/convex/_generated/api"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { duplicateName } from "@/convex/lib/documents"

/** Marks the id of a copy the account has not answered for yet. */
const COPYING = "copying:"

/** Whether a card is of a copy still being made: there is nothing to open. */
export const isCopying = ({ _id }: Pick<Doc<"documents">, "_id">) =>
  _id.startsWith(COPYING)

/**
 * The library as it is while a document is being copied: the copy first, as
 * the newest, under the name the account will give it.
 */
export function withCopy(
  documents: Doc<"documents">[],
  documentId: Id<"documents">,
  now: number
): Doc<"documents">[] {
  const source = documents.find(({ _id }) => _id === documentId)
  if (!source) return documents
  const { _creationTime, ownerId, width, height } = source
  // Several may be on their way at once.
  const nth = documents.filter(isCopying).length
  return [
    {
      _id: `${COPYING}${nth}` as Id<"documents">,
      _creationTime,
      ownerId,
      width,
      height,
      name: duplicateName(
        source.name,
        documents.map(({ name }) => name)
      ),
      createdAt: now,
      updatedAt: now,
    },
    ...documents,
  ]
}

/** Shows the copy at once. Convex takes it away again if none is made. */
export const showCopy: OptimisticUpdate<{ documentId: Id<"documents"> }> = (
  library,
  { documentId }
) => {
  const documents = library.getQuery(api.documents.list, {})
  if (documents)
    library.setQuery(
      api.documents.list,
      {},
      withCopy(documents, documentId, Date.now())
    )
}
