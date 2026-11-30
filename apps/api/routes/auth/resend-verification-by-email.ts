import { Hono } from "hono";
import { z } from "zod";

import { prisma } from "../../lib/prisma";
import { signEmailVerificationToken } from "../../lib/jwt";
import {
    sendEmailVerificationCode,
    EmailVerificationError,
} from "../../services/auth/email-verification.service";
import {
    checkResendVerificationByEmailRateLimit,
} from "../../services/security/rate-limit.service";

const Schema = z.object({
    email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
});

const route = new Hono();

route.post("/", async (c) => {
    try {
        let body: unknown;
        try {
            body = await c.req.json();
        } catch {
            return c.json({ success: false, message: "Invalid JSON request body." }, 400);
        }

        const parsed = Schema.safeParse(body);
        if (!parsed.success) {
            return c.json({ success: false, errors: parsed.error.flatten() }, 400);
        }

        const ip = c.req.header("x-real-ip") ?? c.req.header("x-forwarded-for") ?? "unknown";

        let limit;
        try {
            limit = await checkResendVerificationByEmailRateLimit(ip, parsed.data.email);
        } catch {
            return c.json({ success: false, message: "Verification service temporarily unavailable. Please try again later." }, 503);
        }

        if (!limit.success) {
            c.header("Retry-After", String(Math.max(1, Math.ceil((limit.reset - Date.now()) / 1000))));
            return c.json({ success: false, message: "Too many requests. Please try again later." }, 429);
        }

        const generic = {
            success: true,
            message: "If an unverified account exists for that email, a verification code will be sent.",
        };

        const user = await prisma.user.findUnique({
            where: { email: parsed.data.email },
            select: { id: true, emailVerifiedAt: true },
        });

        if (!user || user.emailVerifiedAt) {
            return c.json(generic);
        }

        try {
            await sendEmailVerificationCode(user.id);
        } catch (error) {
            if (error instanceof EmailVerificationError && error.statusCode === 409) {
                return c.json(generic);
            }
            throw error;
        }

        return c.json({
            ...generic,
            verificationToken: signEmailVerificationToken(user.id),
        });
    } catch (error) {
        console.error("Email-based verification recovery failed:", error);
        return c.json({ success: false, message: "Unable to process the verification request. Please try again later." }, 500);
    }
});

export default route;
