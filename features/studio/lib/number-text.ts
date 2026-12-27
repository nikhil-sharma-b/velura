/** A minus as it is set in type, which is wider than the hyphen on the key. */
const MINUS = "\u2212"

/** A number as its field shows it: "+12" and "−12" where it can be either. */
export function writeNumber(value: number, decimals: number, signed = false) {
  // Rounded first, so that nothing is ever "+0".
  const shown = Number(value.toFixed(decimals))
  if (!signed) return String(shown)
  return shown > 0 ? `+${shown}` : String(shown).replace("-", MINUS)
}

/** What was typed, or left as the field had it, as a number; NaN if neither. */
export const readNumber = (text: string) =>
  Number.parseFloat(text.trim().replace(MINUS, "-"))
