/**
 * The corner mark of a button that opens a panel beside it, as against the
 * dots on a slot whose second press swaps the tool. It takes the top corner,
 * clear of a setting's value underneath. Its button is `relative`.
 */
export function MenuNotch() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-1 right-1 size-1 bg-current opacity-60 [clip-path:polygon(0_0,100%_0,100%_100%)]"
    />
  )
}
