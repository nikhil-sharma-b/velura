"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useAuthActions } from "@convex-dev/auth/react"
import { ArrowLeftIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { FieldNote } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { APP_NAME } from "@/lib/constants"
import { toast } from "@/lib/toast"
import {
  type CodeFormValues,
  codeFormSchema,
  type EmailFormValues,
  emailFormSchema,
} from "@/features/library/lib/schemas"

const PROVIDER = "email-code"

/**
 * Two steps, one provider: the address receives a code, the code becomes a
 * session. There is no password field anywhere in this flow by design (D8).
 * Where a session leads is the page's to say, which has the form go as it
 * begins.
 */
export function SignInForm() {
  const { signIn } = useAuthActions()
  const [email, setEmail] = useState<string | null>(null)

  const emailForm = useForm<EmailFormValues>({
    defaultValues: { email: "" },
    resolver: zodResolver(emailFormSchema),
  })
  const codeForm = useForm<CodeFormValues>({
    defaultValues: { code: "" },
    resolver: zodResolver(codeFormSchema),
  })

  const requestCode = async ({ email: address }: EmailFormValues) => {
    try {
      await signIn(PROVIDER, { email: address })
      setEmail(address)
      codeForm.reset({ code: "" })
      toast.success(`Code sent to ${address}`)
    } catch {
      toast.error("Could not send that code. Check the address and try again.")
    }
  }

  const submitCode = async ({ code }: CodeFormValues) => {
    if (email === null) return
    try {
      await signIn(PROVIDER, { email, code })
    } catch {
      codeForm.setError("code", {
        message: "That code is wrong or has expired. Ask for a new one.",
      })
    }
  }

  if (email === null) {
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={emailForm.handleSubmit(requestCode)}
        noValidate
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="you@example.com"
            className="h-10"
            aria-describedby="email-note"
            aria-invalid={emailForm.formState.errors.email !== undefined}
            {...emailForm.register("email")}
          />
          <FieldNote
            id="email-note"
            error={emailForm.formState.errors.email?.message}
            help={`${APP_NAME} emails a one-time code. There is no password to remember.`}
          />
        </div>
        <Button
          type="submit"
          size="lg"
          busy={emailForm.formState.isSubmitting && "Sending…"}
        >
          <EnvelopeSimpleIcon />
          Send me a code
        </Button>
      </form>
    )
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={codeForm.handleSubmit(submitCode)}
      noValidate
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="code">Code</Label>
        <Input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          placeholder="12345678"
          className="h-10"
          aria-describedby="code-note"
          aria-invalid={codeForm.formState.errors.code !== undefined}
          {...codeForm.register("code")}
        />
        <FieldNote
          id="code-note"
          error={codeForm.formState.errors.code?.message}
          help={`Sent to ${email}. It expires in fifteen minutes.`}
        />
      </div>
      <Button
        type="submit"
        size="lg"
        // Until the page has heard of the session, too.
        busy={
          (codeForm.formState.isSubmitting ||
            codeForm.formState.isSubmitSuccessful) &&
          "Signing in…"
        }
      >
        Sign in
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="lg"
        onClick={() => setEmail(null)}
      >
        <ArrowLeftIcon />
        Use a different address
      </Button>
    </form>
  )
}
