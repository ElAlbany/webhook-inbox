import { z } from "zod";

export const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address.")
    .max(254, "Email address is too long."),

  password: z
    .string()
    .min(12, "Password must be at least 12 characters long.")
    .max(128, "Password must not exceed 128 characters."),
});
