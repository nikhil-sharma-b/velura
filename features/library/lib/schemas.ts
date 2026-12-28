import z from "zod"

export const emailFormSchema = z.object({
  email: z.email("Enter the email address you want the code sent to."),
})

export const codeFormSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{8}$/, "The code is the eight digits from the email."),
})

export type EmailFormValues = z.infer<typeof emailFormSchema>
export type CodeFormValues = z.infer<typeof codeFormSchema>
