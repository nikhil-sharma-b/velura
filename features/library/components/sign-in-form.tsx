"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useAuthActions } from "@convex-dev/auth/react"
import {
  ArrowLeftIcon,
  CloudArrowUpIcon,
  EnvelopeSimpleIcon,
} from "@phosphor-icons/react"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { useForm } from "react-hook-form"

import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import { FieldNote } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createLocalBlobStore } from "@/engine/store/blob-store"
import { createDocumentStore } from "@/engine/store/document-store"
import {
  type CodeFormValues,
  codeFormSchema,
  type EmailFormValues,
  emailFormSchema,
} from "@/features/library/lib/schemas"
import {
  forgetSignedOut,
  signedOutAddress,
} from "@/features/library/lib/signed-out"
import { isAnonymousDocumentId } from "@/lib/anonymous-document-id"
import { APP_NAME } from "@/lib/constants"
import { SIGNED_IN_TOAST, toast } from "@/lib/toast"
import { cn } from "@/lib/utils"

const PROVIDER = "email-code"

/** How long after a code is sent before another can be asked for. */
const RESEND_WAIT_MS = 60_000
/** As long as `convex/auth.ts` lets a code work. */
const CODE_LIFETIME_MS = 15 * 60_000

const SEND_FAILED = "Could not send that code. Check the address and try again."
const WRONG = "That code is wrong. Check the latest email and try again."
const EXPIRED = "That code has expired. Send a new one."

/** The 40px field of this page (13a), faded whole while it waits (13d). */
const FIELD =
  "mt-1 h-10 px-[11px] placeholder:text-ink-3 disabled:text-ink disabled:opacity-60 disabled:placeholder:text-ink-3 dark:placeholder:text-ink-2 dark:disabled:placeholder:text-ink-2"
/** The help or the error, two lines high so that nothing below moves. */
const NOTE =
  "mt-2.5 h-13.5 content-start leading-[15px] *:leading-[15px] [&_[data-slot=field-error]]:leading-[15px]"
/** At work it stays ink, with the spinner (13d, 13h). */
const PRIMARY =
  "w-full aria-busy:bg-ink! aria-busy:text-paper-raised! [&_[role=status]]:text-current"

type Sent = Readonly<{
  email: string
  /** When the code was asked for, which its fifteen minutes run from. */
  askedAt: number
  /** When another may be asked for. */
  againAt: number
  /** Not the first to this address. */
  again: boolean
}>

/** How many drawings are on this device alone, and so will move (13a). */
function useDrawingsHere(): number {
  const [count, setCount] = useState(0)
  useEffect(() => {
    let current = true
    createDocumentStore(createLocalBlobStore())
      .list()
      .then(
        (documents) => {
          if (current)
            setCount(
              documents.filter(({ id }) => isAnonymousDocumentId(id)).length
            )
        },
        // Unreadable storage holds nothing that could be counted.
        () => {}
      )
    return () => {
      current = false
    }
  }, [])
  return count
}

/** Whole seconds left until then, counting down on screen. */
function useSecondsUntil(time: number): number {
  return useSyncExternalStore(
    useCallback((changed: () => void) => {
      const timer = setInterval(changed, 250)
      return () => clearInterval(timer)
    }, []),
    () => Math.max(0, Math.ceil((time - Date.now()) / 1000)),
    () => 0
  )
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

/**
 * Two steps, one provider: the address receives a code, the code becomes a
 * session. There is no password field anywhere in this flow by design (D8).
 * Where a session leads is the page's to say, which has the form go as it
 * begins.
 *
 * Every slot has a fixed height, so no step, state or message moves what is
 * under it (13a–13w).
 */
export function SignInForm() {
  const { signIn } = useAuthActions()
  const [signedOut, setSignedOut] = useState(signedOutAddress)
  const [sent, setSent] = useState<Sent | null>(null)
  const [resending, setResending] = useState(false)
  const [expired, setExpired] = useState(false)
  const drawings = useDrawingsHere()
  const wait = useSecondsUntil(sent?.againAt ?? 0)
  /** The field the keyboard was in as it was sent off, to go back to. */
  const returnTo = useRef<"email" | "code">(null)

  const emailForm = useForm<EmailFormValues>({
    defaultValues: { email: signedOut ?? "" },
    resolver: zodResolver(emailFormSchema),
    // A press of the button leaves the focus on it, as drawn (13c).
    shouldFocusError: false,
  })
  const codeForm = useForm<CodeFormValues>({
    defaultValues: { code: "" },
    resolver: zodResolver(codeFormSchema),
    shouldFocusError: false,
  })
  const sending = emailForm.formState.isSubmitting
  // Until the page has heard of the session, too.
  const signingIn =
    codeForm.formState.isSubmitting || codeForm.formState.isSubmitSuccessful

  // Kept from before the sign-out, the address has the caret at its end (13w).
  useEffect(() => {
    if (!signedOut) return
    const field = document.getElementById("email") as HTMLInputElement | null
    if (!field) return
    field.value = ""
    field.value = signedOut
  }, [signedOut])

  // A new code is typed straight in (13l).
  const { setFocus: focusCode } = codeForm
  useEffect(() => {
    if (sent?.again && !resending) focusCode("code")
  }, [sent, resending, focusCode])

  const { setFocus: focusEmail } = emailForm
  useEffect(() => {
    if (sending || signingIn || !returnTo.current) return
    if (returnTo.current === "email") focusEmail("email")
    else focusCode("code")
    returnTo.current = null
  }, [sending, signingIn, focusEmail, focusCode])

  function noteFocus(field: "email" | "code") {
    if (document.activeElement?.id === field) returnTo.current = field
  }

  async function send(email: string, again: boolean) {
    const askedAt = Date.now()
    await signIn(PROVIDER, { email })
    setSent({ email, askedAt, againAt: Date.now() + RESEND_WAIT_MS, again })
  }

  const requestCode = async ({ email }: EmailFormValues) => {
    try {
      await send(email, false)
      codeForm.reset({ code: "" })
      setExpired(false)
      forgetSignedOut()
      setSignedOut(null)
    } catch {
      emailForm.setError("email", { type: "send", message: SEND_FAILED })
    }
  }

  async function sendAgain(email: string) {
    setResending(true)
    setExpired(false)
    // The code that was there stops working as another is made.
    codeForm.reset({ code: "" })
    try {
      await send(email, true)
    } catch {
      codeForm.setError("code", { message: SEND_FAILED })
    } finally {
      setResending(false)
    }
  }

  const submitCode = async ({ code }: CodeFormValues) => {
    if (sent === null) return
    try {
      await signIn(PROVIDER, { email: sent.email, code })
      forgetSignedOut()
      toast.success(`Signed in as ${sent.email}`, { id: SIGNED_IN_TOAST })
    } catch {
      // The account says only that it will not do. Past its time, that is why.
      const late = Date.now() - sent.askedAt >= CODE_LIFETIME_MS
      setExpired(late)
      codeForm.setError("code", { message: late ? EXPIRED : WRONG })
    }
  }

  const emailError = emailForm.formState.errors.email
  const codeError = expired ? EXPIRED : codeForm.formState.errors.code?.message

  return (
    <div className="w-full max-w-100 pt-[max(1.5rem,calc(50svh-12.625rem))]">
      <h1 className="h-[39px] text-page-title leading-[39px]">
        Sign in to <Logo />
      </h1>
      <p className="mt-2.5 h-13.75 text-body leading-[22.5px] text-ink-2">
        {signedOut !== null && sent === null
          ? "You are signed out. Your documents stay in your account."
          : "Your drawings follow you to every device you sign in on."}
      </p>

      {sent === null ? (
        <form
          key="email"
          onSubmit={(event) => {
            noteFocus("email")
            void emailForm.handleSubmit(requestCode)(event)
          }}
          noValidate
        >
          <Label htmlFor="email" className="block h-4 leading-4 text-ink-2">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="you@example.com"
            className={FIELD}
            disabled={sending}
            aria-describedby="email-note"
            aria-invalid={emailError !== undefined}
            {...emailForm.register("email")}
          />
          <FieldNote
            id="email-note"
            className={NOTE}
            error={emailError?.message}
            help={`${APP_NAME} emails a one-time code. There is no password to remember.`}
          />
          <Button
            type="submit"
            size="lg"
            className={PRIMARY}
            busy={sending && "Sending…"}
          >
            <EnvelopeSimpleIcon />
            {emailError?.type === "send" ? "Try again" : "Send me a code"}
          </Button>
        </form>
      ) : (
        <form
          key="code"
          onSubmit={(event) => {
            noteFocus("code")
            void codeForm.handleSubmit(submitCode)(event)
          }}
          noValidate
        >
          <Label htmlFor="code" className="block h-4 leading-4 text-ink-2">
            Code
          </Label>
          <Input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            placeholder="12345678"
            className={FIELD}
            disabled={signingIn || resending}
            aria-describedby="code-note"
            aria-invalid={codeError !== undefined}
            {...codeForm.register("code")}
          />
          <FieldNote
            id="code-note"
            className={NOTE}
            error={resending ? undefined : codeError}
            help={
              resending
                ? `Sending a new code to ${sent.email}…`
                : sent.again
                  ? `New code sent to ${sent.email}.`
                  : `Sent to ${sent.email}. It expires in fifteen minutes.`
            }
          />
          <Button
            type="submit"
            size="lg"
            className={PRIMARY}
            disabled={expired || resending}
            busy={signingIn && "Signing in…"}
          >
            Sign in
          </Button>
          <div className="mt-4 flex justify-between">
            <Button
              type="button"
              variant="ghost"
              // 8px past the column either side, for the words to line up.
              className="-ml-2 w-50.75 justify-start"
              disabled={signingIn}
              onClick={() => setSent(null)}
            >
              <ArrowLeftIcon />
              Use a different address
            </Button>
            <Button
              type="button"
              variant="ghost"
              className={cn(
                "-mr-2 justify-start",
                // Wide enough for the longest count, so the words stay put.
                resending ? "w-18.25 pr-0" : wait > 0 && "w-44.75"
              )}
              disabled={signingIn || resending || wait > 0}
              onClick={() => void sendAgain(sent.email)}
            >
              {resending
                ? "Sending…"
                : wait > 0
                  ? `Send a new code in ${clock(wait)}`
                  : "Send a new code"}
            </Button>
          </div>
        </form>
      )}

      {drawings > 0 && (
        <p className="mt-6 flex items-center gap-3 rounded-xl border border-hairline px-4 py-3 text-label leading-5 text-ink-2">
          <CloudArrowUpIcon className="size-4 shrink-0" />
          {drawings === 1
            ? "1 drawing on this device moves to your library."
            : `${drawings} drawings on this device move to your library.`}
        </p>
      )}
    </div>
  )
}
