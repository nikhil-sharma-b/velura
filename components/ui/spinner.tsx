import { cn } from "@/lib/utils"

/**
 * A quarter turn of ink going round its own faint track. `arc` is the one the
 * canvas's states draw (app redesign 15): three quarters of a turn, no track,
 * going round in steps (`--animate-tick` says why).
 */
function Spinner({
  className,
  arc = false,
  ...props
}: React.ComponentProps<"svg"> & { arc?: boolean }) {
  return (
    <svg
      role="status"
      aria-label="Loading"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={arc ? 1.25 : 1.5}
      strokeLinecap="round"
      className={cn(
        "size-4 shrink-0",
        arc ? "animate-tick" : "animate-spin",
        className
      )}
      {...props}
    >
      {arc ? (
        <path d="M8 2A6 6 0 1 1 2 8" />
      ) : (
        <>
          <circle cx={8} cy={8} r={5.75} strokeOpacity={0.3} />
          <path d="M8 2.25A5.75 5.75 0 0 1 13.75 8" />
        </>
      )}
    </svg>
  )
}

export { Spinner }
