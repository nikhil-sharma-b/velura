import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"

import { SharedView } from "@/features/library/components/shared-view"
import { APP_NAME } from "@/lib/constants"
import { getPublicShare } from "@/lib/public-share"

type SharePageProps = { params: Promise<{ token: string }> }

export async function generateMetadata({
  params,
}: SharePageProps): Promise<Metadata> {
  const { token } = await params
  const share = await getPublicShare(token)
  if (share === null) {
    return {
      title: `Unavailable | ${APP_NAME}`,
      robots: { index: false, follow: false },
    }
  }

  const requestHeaders = await headers()
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host")
  if (host === null) return { title: `Shared work | ${APP_NAME}` }
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https"
  const image = new URL(
    `/s/${encodeURIComponent(token)}/image?v=${share.previewVersion}&card`,
    `${protocol}://${host}`
  )
  return {
    title: `Shared work | ${APP_NAME}`,
    description: `A work in progress shared from ${APP_NAME}.`,
    robots: { index: false, follow: false },
    openGraph: {
      title: `Shared work from ${APP_NAME}`,
      description: `A work in progress shared from ${APP_NAME}.`,
      images: [image],
      type: "website",
    },
    twitter: { card: "summary_large_image", images: [image] },
  }
}

export default async function SharePage({ params }: SharePageProps) {
  const { token } = await params
  const share = await getPublicShare(token)
  if (share === null) notFound()

  // The image endpoint proxies only the flattened PNG. This page deliberately
  // does not mount the studio, Convex auth, WebGPU, or document loaders.
  return (
    <SharedView
      name={share.name}
      width={share.width}
      height={share.height}
      src={`/s/${encodeURIComponent(token)}/image?v=${share.previewVersion}`}
    />
  )
}
