import { cn } from "@/lib/utils"

/** A quarter turn of ink going round its own faint track. */
function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg
      role="status"
      aria-label="Loading"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      className={cn("size-4 shrink-0 animate-spin", className)}
      {...props}
    >
      <circle cx={8} cy={8} r={5.75} strokeOpacity={0.3} />
      <path d="M8 2.25A5.75 5.75 0 0 1 13.75 8" />
    </svg>
  )
}

export { Spinner }
