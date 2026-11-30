import { Hono } from "hono";

import { SignupSchema } from "../../validators/auth";
import {
    signupUser,
    SignupError,
} from "../../services/auth/signup.service";

import { checkSignupRateLimit } from "../../services/security/rate-limit.service";

const signup = new Hono();

signup.post("/", async (c) => {
    try {
        let body: unknown;

        try {
            body = await c.req.json();
        } catch {
            return c.json(
                {
                    success: false,
                    message: "Invalid JSON request body.",
                },
                400,
            );
        }
        const result = SignupSchema.safeParse(body);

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

        let rateLimit;

        try {
            rateLimit = await checkSignupRateLimit(ip);
        } catch {
            return c.json(
                {
                    success: false,
                    message: "Signup service temporarily unavailable. Please try again later.",
                },
                503
            );
        }

        if (!rateLimit.success) {
            c.header(
                "Retry-After",
                String(
                    Math.max(
                        1,
                        Math.ceil((rateLimit.reset - Date.now()) / 1000),
                    ),
                )
            );

            return c.json(
                {
                    success: false,
                    message: "Too many signup attempts. Please try again later.",
                },
                429
            );
        }

        const user = await signupUser(result.data);

        return c.json(
            {
                success: true,
                ...user,
            },
            201,
        );
    } catch (error) {
        if (error instanceof SignupError) {
            return c.json(
                {
                    success: false,
                    message: error.message,
                },
                error.statusCode,
            );
        }

        console.error("Signup failed:", error);

        return c.json(
            {
                success: false,
                message: "Unable to create your account.",
            },
            500,
        );
    }
});

export default signup;