/**
 * Copies a link that is still being made. The clipboard is handed the promise
 * rather than its answer, as Safari takes a copy only straight after a press.
 */
export async function copyShareLink(token: Promise<string>): Promise<void> {
  const url = token.then((made) => `${window.location.origin}/s/${made}`)
  if (typeof ClipboardItem === "undefined")
    return navigator.clipboard.writeText(await url)
  await navigator.clipboard.write([
    new ClipboardItem({
      "text/plain": url.then(
        (text) => new Blob([text], { type: "text/plain" })
      ),
    }),
  ])
}
