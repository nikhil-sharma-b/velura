import type { ComponentProps, ReactNode } from "react"

/**
 * What stands in the middle of the studio when there is nothing to paint on
 * (app redesign 15): what happened, what it means, and what to do. Its title
 * is 46 above the middle, as both frames that use it draw it.
 */
export function StateMessage({
  title,
  body,
  children,
  ...props
}: ComponentProps<"div"> & {
  title: string
  body: string
  children: ReactNode
}) {
  return (
    <div
      {...props}
      className="absolute inset-x-0 top-[calc(50%-46px)] flex flex-col items-center px-7 text-center"
    >
      <h1 className="text-body leading-4.5 font-medium wrap-anywhere">
        {title}
      </h1>
      <p className="mt-2 text-label leading-4 text-ink-2">{body}</p>
      <div className="mt-7 flex gap-2">{children}</div>
    </div>
  )
}
