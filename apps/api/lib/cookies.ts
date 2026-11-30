
import { setCookie, deleteCookie } from "hono/cookie";
import type { Context } from "hono";

const COOKIE_NAME = "refresh_token";

const IS_PRODUCTION = process.env.NODE_ENV === "production";

const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: IS_PRODUCTION ? "None" as const : "Lax" as const,
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
};

export function setRefreshCookie(c: Context, token: string) {
    setCookie(c, COOKIE_NAME, token, COOKIE_OPTIONS);
}

export function clearRefreshCookie(c: Context) {
    deleteCookie(c, COOKIE_NAME, {
        path: "/",
        secure: IS_PRODUCTION,
        sameSite: IS_PRODUCTION ? "None" : "Lax",
    });
}

export function getRefreshCookieName() {
    return COOKIE_NAME;
}
