"use client"

import { useSyncExternalStore } from "react"

/**
 * A preference kept on this device and, signed in, with the account (32). The
 * device's copy is what the app reads, so a choice holds from the first frame
 * and with no connection. Each choice is marked unsent until the account has
 * it, so one made as the connection went is sent the next time there is one.
 */

/**
 * Where the last choice stands with the account: nothing on its way, on its
 * way, or turned away.
 */
export type SendPhase = "settled" | "sending" | "refused"

/** Takes a value to the account. What it returns settles once it is there. */
type Send<T> = (value: T) => unknown
/** Joins a value to what the account has, and answers with the two as one. */
type Claim<T> = (value: T) => Promise<T>

export function createAccountPreference<T>({
  key,
  parse,
  format,
}: {
  /** Where the device keeps it. */
  key: string
  /** What stored text says; the default for none, and for nonsense. */
  parse(stored: string | null): T
  /** The text to store, or null to store nothing. */
  format(value: T): string | null
}) {
  // Present while the device's copy is the account's rather than a choice made
  // signed out. Only the latter is ever claimed into an account, so one
  // artist's choice never lands in the next one's.
  const accountKey = `${key}.account`
  /** Present while the account has yet to confirm the device's copy. */
  const unsentKey = `${key}.unsent`

  const initial = parse(null)
  /**
   * What was last read, beside the text it was read from: the same value for
   * the same text, as a store's snapshot has to be. Where storage refuses a
   * write the value alone changes, so it still holds until the page goes.
   */
  let last: { stored: string | null; value: T } = {
    stored: null,
    value: initial,
  }
  let phase: SendPhase = "settled"
  let send: Send<T> | null = null
  /** Counts what was sent, so that only the last answer says how it went. */
  let sent = 0
  /** Sends what was turned away again. */
  let again: (() => void) | null = null

  const listeners = new Set<() => void>()
  const tell = () => {
    for (const listener of listeners) listener()
  }

  function readText(name: string): string | null {
    try {
      return localStorage.getItem(name)
    } catch {
      return name === key ? last.stored : null
    }
  }

  function read(): T {
    const stored = readText(key)
    if (stored !== last.stored) last = { stored, value: parse(stored) }
    return last.value
  }

  function store(value: T | null, account: boolean, unsent: boolean) {
    const stored = value === null ? null : format(value)
    const mark = (name: string, on: boolean) =>
      on ? localStorage.setItem(name, "1") : localStorage.removeItem(name)
    try {
      if (stored === null) localStorage.removeItem(key)
      else localStorage.setItem(key, stored)
      mark(accountKey, account)
      mark(unsentKey, unsent)
      last = { stored, value: value ?? initial }
    } catch {
      last = { stored: readText(key), value: value ?? initial }
    }
    tell()
  }

  /** Runs what takes the device's copy to the account, and says how it went. */
  function push(run: () => Promise<T>) {
    const mine = ++sent
    again = () => push(run)
    phase = "sending"
    tell()
    run().then(
      (kept) => {
        if (mine !== sent) return
        phase = "settled"
        store(kept, true, false)
      },
      () => {
        if (mine !== sent) return
        phase = "refused"
        tell()
      }
    )
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    // Another tab's choice arrives as a storage event; this tab's own notify
    // directly, since the event never fires in the tab that wrote.
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) listener()
    }
    window.addEventListener("storage", onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener("storage", onStorage)
    }
  }

  const ofAccount = () => readText(accountKey) !== null
  const unsent = () => readText(unsentKey) !== null
  /** A choice made on this device while signed out, if there is one. */
  const unclaimed = (): T | null =>
    ofAccount() || readText(key) === null ? null : read()

  const up = (to: Send<T>) =>
    push(async () => {
      await to(read())
      return read()
    })

  return {
    read,
    /** The preference, kept current as it changes here or in another tab. */
    use: () => useSyncExternalStore(subscribe, read, () => initial),
    /** Whether this device has a copy to go by. */
    useStored: () =>
      useSyncExternalStore(
        subscribe,
        () => readText(key) !== null,
        () => false
      ),
    usePhase: () =>
      useSyncExternalStore(
        subscribe,
        () => phase,
        () => "settled" as SendPhase
      ),

    /** The artist's choice, from now on: here and, signed in, everywhere. */
    write(value: T) {
      store(value, send !== null, send !== null)
      if (send) up(send)
    },

    /**
     * Has the artist's choices go to their account; null when signed out. One
     * the account never confirmed goes at once.
     */
    connect(next: Send<T> | null) {
      send = next
      if (send && unsent() && phase !== "sending") up(send)
    },

    /**
     * Squares this device with what the account has, null for nothing. A choice
     * still on its way there stands, and one made signed out is claimed: where
     * the account has none of its own, or by `claim`, which joins the two.
     */
    settle(value: T | null, claim?: Claim<T>) {
      if (unsent() || phase !== "settled") return
      const local = unclaimed()
      if (local !== null && claim) push(() => claim(read()))
      else if (local !== null && value === null && send) up(send)
      else if (value !== null) store(value, true, false)
    },

    /** Sends again what was turned away. */
    retry() {
      if (phase === "refused") again?.()
    },

    unclaimed,
    /** Whether the device's copy is the account's. */
    ofAccount,

    /**
     * Drops the account's choice at sign-out, so the next person on this
     * machine neither sees it nor claims it; a choice made signed out is this
     * device's own and stays.
     */
    forget() {
      sent++
      phase = "settled"
      if (ofAccount()) store(null, false, false)
      else tell()
    },
  }
}

export type AccountPreference<T> = ReturnType<typeof createAccountPreference<T>>
