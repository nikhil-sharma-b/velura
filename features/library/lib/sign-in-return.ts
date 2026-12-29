import { isAnonymousDocumentId } from "@/lib/anonymous-document-id"

/** What names the painting to come back to, in the sign-in page's address. */
const PAINTING = "painting"

/** What names the account's painting to open, likewise. */
const DOCUMENT = "document"

/** Where to sign in with another account, so as to come back to a document. */
export function signInToOpen(documentId: string): string {
  return `/signin?${new URLSearchParams({ [DOCUMENT]: documentId })}`
}

/**
 * The document `signInToOpen` named. It goes into a path, so nothing but what
 * an id is written in passes.
 */
export function documentToOpen(
  search: Pick<URLSearchParams, "get">
): string | undefined {
  const id = search.get(DOCUMENT)
  return id && /^[\w-]+$/.test(id) ? id : undefined
}

/**
 * Where to sign in from a painting that is on this device alone, so as to come
 * back to it: by its id here, as it has none on an account yet.
 */
export function signInFrom(documentId?: string): string {
  return documentId && isAnonymousDocumentId(documentId)
    ? `/signin?${new URLSearchParams({ [PAINTING]: documentId })}`
    : "/signin"
}

/** The painting `signInFrom` named. Any other sign-in ends in the library. */
export function paintingToReturnTo(
  search: Pick<URLSearchParams, "get">
): string | undefined {
  const id = search.get(PAINTING)
  return id && isAnonymousDocumentId(id) ? id : undefined
}
