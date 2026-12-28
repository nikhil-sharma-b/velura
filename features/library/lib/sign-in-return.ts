import { isAnonymousDocumentId } from "@/lib/anonymous-document-id"

/** What names the painting to come back to, in the sign-in page's address. */
const PAINTING = "painting"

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
