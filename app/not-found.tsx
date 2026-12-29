import { ErrorPage, OpenVelura } from "@/components/error-page"
import { PageNotFoundIllustration } from "@/components/error-illustrations"

export default function NotFound() {
  return (
    <ErrorPage
      picture={<PageNotFoundIllustration />}
      title="There's nothing at this address."
      body="The link may be mistyped, or the page has moved."
    >
      <OpenVelura />
    </ErrorPage>
  )
}
