import { z } from "zod";

export const LoginSchema = z.object({
    email: z.email(),
    password: z.string().min(8),
});

export type LoginInput = z.infer<typeof LoginSchema>;

export const SignupSchema = z.object({
    email: z.email().trim().toLowerCase(),

    password: z.string().min(8).max(128),

    username: z
        .string()
        .trim()
        .toLowerCase()
        .min(3)
        .max(30)
        .regex(
            /^[a-zA-Z0-9_]+$/,
            "Username can contain only letters, numbers, and underscores.",
        ),

    fullName: z.string().trim().min(2).max(100),

    displayName: z.string().trim().min(2).max(50),
});

export type SignupInput = z.infer<typeof SignupSchema>;