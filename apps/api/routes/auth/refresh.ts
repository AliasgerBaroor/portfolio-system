
import { Hono } from "hono";
import { getCookie } from "hono/cookie";

import { refreshUserSession } from "../../services/auth/refresh.service";
import { setRefreshCookie } from "../../lib/cookies";
import { AuthError } from "../../lib/auth-error";

const refresh = new Hono();

refresh.post("/", async (c) => {
    const refreshToken = getCookie(c, "refresh_token");

    if (!refreshToken) {
        return c.json(
            {
                success: false,
                message: "Missing refresh token.",
            },
            401
        );
    }

    try {
        const auth = await refreshUserSession(refreshToken);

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

        console.error("Refresh session error:", error);

        return c.json(
            {
                success: false,
                message: "Internal server error.",
            },
            500
        );
    }
});

export default refresh;
