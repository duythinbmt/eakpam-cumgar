import { z } from "zod";

export const ADMIN_ROLES = ["owner", "admin"] as const;

export const adminSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("invalidEmail")),
  role: z.enum(ADMIN_ROLES),
});

export type AdminInput = z.input<typeof adminSchema>;
