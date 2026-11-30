
import jwt from "jsonwebtoken";
import { env } from "./env";

export interface AccessTokenPayload {
    userId: string;
    role: string;
}

export interface RefreshTokenPayload {
    sessionId: string;
    userId: string;
}

export interface EmailVerificationTokenPayload {
    userId: string;
    purpose: "email-verification";
}

const JWT_ALGORITHM = "HS256" as const;

function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

export function signAccessToken(
    payload: AccessTokenPayload,
) {
    return jwt.sign(
        payload,
        env.JWT_ACCESS_SECRET,
        {
            algorithm: JWT_ALGORITHM,
            expiresIn: env.ACCESS_TOKEN_EXPIRES_IN,
        },
    );
}

export function signRefreshToken(
    payload: RefreshTokenPayload,
) {
    return jwt.sign(
        payload,
        env.JWT_REFRESH_SECRET,
        {
            algorithm: JWT_ALGORITHM,
            expiresIn: env.REFRESH_TOKEN_EXPIRES_IN,
        },
    );
}

export function verifyAccessToken(
    token: string,
): AccessTokenPayload {
    const payload = jwt.verify(
        token,
        env.JWT_ACCESS_SECRET,
        { algorithms: [JWT_ALGORITHM] },
    );

    if (
        !isRecord(payload) ||
        typeof payload.userId !== "string" ||
        !payload.userId ||
        typeof payload.role !== "string" ||
        !payload.role
    ) {
        throw new Error("Invalid access token payload.");
    }

    return {
        userId: payload.userId,
        role: payload.role,
    };
}

export function verifyRefreshToken(
    token: string,
): RefreshTokenPayload {
    const payload = jwt.verify(
        token,
        env.JWT_REFRESH_SECRET,
        { algorithms: [JWT_ALGORITHM] },
    );

    if (
        !isRecord(payload) ||
        typeof payload.userId !== "string" ||
        !payload.userId ||
        typeof payload.sessionId !== "string" ||
        !payload.sessionId
    ) {
        throw new Error("Invalid refresh token payload.");
    }

    return {
        userId: payload.userId,
        sessionId: payload.sessionId,
    };
}

export function signEmailVerificationToken(userId: string) {
    return jwt.sign(
        {
            userId,
            purpose: "email-verification",
        },
        env.JWT_EMAIL_VERIFICATION_SECRET,
        {
            algorithm: JWT_ALGORITHM,
            expiresIn: "15m",
        },
    );
}

export function verifyEmailVerificationToken(
    token: string,
): EmailVerificationTokenPayload {
    const payload = jwt.verify(
        token,
        env.JWT_EMAIL_VERIFICATION_SECRET,
        { algorithms: [JWT_ALGORITHM] },
    );

    if (
        !isRecord(payload) ||
        typeof payload.userId !== "string" ||
        !payload.userId ||
        payload.purpose !== "email-verification"
    ) {
        throw new Error("Invalid email verification token.");
    }

    return {
        userId: payload.userId,
        purpose: "email-verification",
    };
}
