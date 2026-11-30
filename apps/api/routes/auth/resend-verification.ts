import { Hono } from "hono";
import { z } from "zod";

import {
    verifyEmailVerificationToken,
    signEmailVerificationToken,
} from "../../lib/jwt";

import {
    sendEmailVerificationCode,
    EmailVerificationError,
} from "../../services/auth/email-verification.service";

import {
    checkResendVerificationRateLimit,
} from "../../services/security/rate-limit.service";

const ResendVerificationSchema = z.object({
    token: z.string().min(1),
});

const resendVerification = new Hono();

resendVerification.post("/", async (c) => {
    try {
        const body = await c.req.json();
        const result = ResendVerificationSchema.safeParse(body);

        if (!result.success) {
            return c.json(
                {
                    success: false,
                    errors: result.error.flatten(),
                },
                400,
            );
        }

        const payload = verifyEmailVerificationToken(result.data.token);

        const ip =
            c.req.header("x-real-ip") ??
            c.req.header("x-forwarded-for") ??
            "unknown";

        let rateLimit;

        try {
            rateLimit = await checkResendVerificationRateLimit(
                ip,
                payload.userId,
            );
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
                String(
                    Math.max(
                        1,
                        Math.ceil((rateLimit.reset - Date.now()) / 1000)
                    )
                )
            );

            return c.json(
                {
                    success: false,
                    message: "Too many resend attempts. Please try again later.",
                },
                429,
            );
        }

        const response = await sendEmailVerificationCode(payload.userId);
        const verificationToken = signEmailVerificationToken(payload.userId);

        return c.json({
            success: true,
            ...response,
            verificationToken,
        });
    } catch (error) {
        if (error instanceof EmailVerificationError) {
            return c.json(
                {
                    success: false,
                    message: error.message,
                },
                error.statusCode,
            );
        }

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

        console.error("Resend verification failed:", error);

        return c.json(
            {
                success: false,
                message: "Unable to resend the verification email.",
            },
            500,
        );
    }
});

export default resendVerification;