import { Hono } from "hono";

import { z } from "zod";

import {
    confirmEmailVerification,
} from "../../services/auth/confirm-email-verification.service";

import {
    EmailVerificationError,
} from "../../services/auth/email-verification.service";

import { verifyEmailVerificationToken } from "../../lib/jwt";

import {
    checkVerifyEmailRateLimit,
} from "../../services/security/rate-limit.service";

const VerifyEmailSchema = z.object({
    token: z.string().min(1),
    code: z.string().regex(/^\d{6}$/),
});

const verifyEmail = new Hono();

verifyEmail.post("/", async (c) => {
    try {
        const body = await c.req.json();
        const result = VerifyEmailSchema.safeParse(body);

        if (!result.success) {
            return c.json(
                {
                    success: false,
                    errors: result.error.flatten(),
                },
                400,
            );
        }

        const ip =
            c.req.header("x-real-ip") ??
            c.req.header("x-forwarded-for") ??
            "unknown";

        const payload = verifyEmailVerificationToken(result.data.token);

        let rateLimit;

        try {
            rateLimit = await checkVerifyEmailRateLimit(ip, payload.userId);
        } catch {
            return c.json(
                {
                    success: false,
                    message: "Verification service temporarily unavailable. Please try again later.",
                },
                503,
            );
        }

        if (!rateLimit.success) {
            c.header(
                "Retry-After",
                String(Math.ceil((rateLimit.reset - Date.now()) / 1000)),
            );

            return c.json(
                {
                    success: false,
                    message: "Too many verification attempts. Please try again later.",
                },
                429,
            );
        }

        const confirmation = await confirmEmailVerification(
            payload.userId,
            result.data.code,
        );

        return c.json({
            success: true,
            ...confirmation,
        });
    } catch (error) {
        if (
            error instanceof Error &&
            (error.name === "TokenExpiredError" ||
                error.name === "JsonWebTokenError" ||
                error.name === "NotBeforeError")
        ) {
            return c.json(
                {
                    success: false,
                    message: "Verification token is invalid or expired.",
                },
                401,
            );
        }
        
        if (error instanceof EmailVerificationError) {
            return c.json(
                {
                    success: false,
                    message: error.message,
                },
                error.statusCode,
            );
        }

        console.error("Email verification failed:", error);

        return c.json(
            {
                success: false,
                message: "Unable to verify your email address.",
            },
            500,
        );
    }
});

export default verifyEmail;