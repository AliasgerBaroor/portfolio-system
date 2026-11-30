import { Hono } from "hono";

import { setRefreshCookie } from "../../lib/cookies";

import { LoginSchema } from "../../validators/auth";

import { loginUser } from "../../services/auth/login.service";
import { checkLoginRateLimit } from "../../services/security/rate-limit.service";
import { AuthError } from "../../lib/auth-error";

const login = new Hono();

login.post("/", async (c) => {
    try {
        const body = await c.req.json();
        const result = LoginSchema.safeParse(body);

        if (!result.success) {
            return c.json(
                {
                    success: false,
                    errors: result.error.flatten(),
                },
                400
            );
        }

        const { email, password } = result.data;

        const ip =
            c.req.header("x-real-ip") ??
            c.req.header("x-forwarded-for") ??
            "unknown";

        let rateLimit;

        try {
            rateLimit = await checkLoginRateLimit(ip, email);
        } catch {
            console.error("Login rate limiter unavailable.");

            return c.json(
                {
                    success: false,
                    message: "Authentication service temporarily unavailable.",
                },
                503
            );
        }

        if (!rateLimit.success) {
            const retryAfter = Math.max(
                1,
                Math.ceil((rateLimit.reset - Date.now()) / 1000)
            );

            return c.json(
                {
                    success: false,
                    message: "Too many login attempts. Please try again later.",
                    retryAfter,
                },
                429,
                {
                    "Retry-After": String(retryAfter),
                }
            );
        }

        const auth = await loginUser(
            email,
            password
        );

        setRefreshCookie(c, auth.refreshToken);

        return c.json({
            success: true,
            accessToken: auth.accessToken,
            user: auth.user,
        });
    } catch (error) {
        if (error instanceof AuthError) {
            return c.json(
                {
                    success: false,
                    message: error.message,
                },
                error.statusCode
            );
        }

        console.error("Login error:", error);

        return c.json(
            {
                success: false,
                message: "Internal server error.",
            },
            500
        );
    }
});

export default login;