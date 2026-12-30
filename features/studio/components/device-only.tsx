import { Button } from "@/components/ui/button"

/**
 * Signed out, in the sync icon's place: where the painting is kept, and the way
 * to an account, which takes this painting with it (app redesign 40).
 */
export function DeviceOnly() {
  return (
    <>
      <span className="ml-3 shrink-0 text-meta whitespace-nowrap text-ink-2">
        On this device only
      </span>
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="ml-2 px-[7px] font-medium text-ink"
      >
        {/* A full navigation, as the documents icon's is. */}
        {/* oxlint-disable-next-line next/no-html-link-for-pages */}
        <a href="/signin">Sign in</a>
      </Button>
    </>
  )
}
