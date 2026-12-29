import { ErrorPage, OpenVelura } from "@/components/error-page"
import { LinkUnavailableIllustration } from "@/components/error-illustrations"

/** An unknown link and a stopped one look the same: a guess learns nothing. */
export default function ShareNotFound() {
  return (
    <ErrorPage
      picture={<LinkUnavailableIllustration />}
      title="This shared painting isn't available."
      body="The artist may have stopped sharing it, or the link is incomplete."
    >
      <OpenVelura />
    </ErrorPage>
  )
}
