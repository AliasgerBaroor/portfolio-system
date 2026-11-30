
import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "../../lib/redis";
import { hashToken } from "../../lib/hash";

export const loginRateLimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "15 m"),
    prefix: "portfolio-platform:ratelimit:login",
    analytics: false,
});

export const signupRateLimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "1 h"),
    prefix: "portfolio-platform:ratelimit:signup",
    analytics: false,
});

export const verifyEmailRateLimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "10 m"),
    prefix: "portfolio-platform:ratelimit:verify-email",
    analytics: false,
});

export const resendVerificationRateLimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "1 h"),
    prefix: "portfolio-platform:ratelimit:resend-verification",
    analytics: false,
});

export const resendVerificationByEmailRateLimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "1 h"),
    prefix: "portfolio-platform:ratelimit:resend-verification-by-email",
    analytics: false,
});

export function getLoginRateLimitKey(email: string): string {
    const normalizedEmail = email.trim().toLowerCase();

    return `email:${hashToken(normalizedEmail)}`;
}

export async function checkLoginRateLimit(
    ip: string,
    email: string
) {
    const [ipResult, emailResult] = await Promise.all([
        loginRateLimit.limit(`ip:${ip}`),
        loginRateLimit.limit(getLoginRateLimitKey(email)),
    ]);

    const blocked = !ipResult.success || !emailResult.success;

    return {
        success: !blocked,
        limit: Math.min(ipResult.limit, emailResult.limit),
        remaining: Math.min(
            ipResult.remaining,
            emailResult.remaining
        ),
        reset: Math.max(ipResult.reset, emailResult.reset),
    };
}

export async function checkSignupRateLimit(ip: string) {
    return signupRateLimit.limit(`ip:${ip}`);
}

export async function checkVerifyEmailRateLimit(
    ip: string,
    userId: string,
) {
    const [ipResult, userResult] = await Promise.all([
        verifyEmailRateLimit.limit(`ip:${ip}`),
        verifyEmailRateLimit.limit(`user:${userId}`),
    ]);

    return {
        success: ipResult.success && userResult.success,
        limit: Math.min(ipResult.limit, userResult.limit),
        remaining: Math.min(ipResult.remaining, userResult.remaining),
        reset: Math.max(ipResult.reset, userResult.reset),
    };
}

export async function checkResendVerificationRateLimit(
    ip: string,
    userId: string,
) {
    const [ipResult, userResult] = await Promise.all([
        resendVerificationRateLimit.limit(`ip:${ip}`),
        resendVerificationRateLimit.limit(`user:${userId}`),
    ]);

    return {
        success: ipResult.success && userResult.success,
        limit: Math.min(ipResult.limit, userResult.limit),
        remaining: Math.min(ipResult.remaining, userResult.remaining),
        reset: Math.max(ipResult.reset, userResult.reset),
    };
}

export async function checkResendVerificationByEmailRateLimit(
    ip: string,
    email: string,
) {
    const [ipResult, emailResult] = await Promise.all([
        resendVerificationByEmailRateLimit.limit(`ip:${ip}`),
        resendVerificationByEmailRateLimit.limit(`email:${hashToken(email.trim().toLowerCase())}`),
    ]);

    return {
        success: ipResult.success && emailResult.success,
        limit: Math.min(ipResult.limit, emailResult.limit),
        remaining: Math.min(ipResult.remaining, emailResult.remaining),
        reset: Math.max(ipResult.reset, emailResult.reset),
    };
}
