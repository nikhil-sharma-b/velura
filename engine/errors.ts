export type RecoveryAction = "retry" | "reload" | "stop"

export type ExplainedFailure = Readonly<{
  action: RecoveryAction
  message: string
}>

function errorText(error: unknown): string {
  if (error instanceof DOMException) return `${error.name}: ${error.message}`
  return error instanceof Error
    ? `${error.name}: ${error.message}`
    : String(error)
}

export function explainFailure(
  error: unknown,
  area: "graphics" | "storage" | "open"
): ExplainedFailure {
  const text = errorText(error)
  if (area === "storage" && /quota|storage.*full|disk.*full/i.test(text))
    return {
      action: "stop",
      message:
        "This device is out of storage. Stop painting for now, free some browser storage, then reload Velura. Your last successfully saved work is still safe.",
    }
  if (area === "storage")
    return {
      action: "reload",
      message:
        "Velura could not save to this device. Stop painting and reload before continuing; your last successfully saved work is still safe.",
    }
  // These two stand under "Couldn't open <name>." (app redesign 15).
  return {
    action: "retry",
    message:
      area === "open"
        ? "Check your connection and try again. Nothing in it has changed."
        : "The graphics card did not start. Nothing in it has changed.",
  }
}
