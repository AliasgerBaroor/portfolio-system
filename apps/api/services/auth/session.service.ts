import { prisma } from "../../lib/prisma";
import { generateSessionTokens } from "../../lib/session";
import { AuthError } from "../../lib/auth-error";

export async function createSession(
    userId: string
) {
    const {
        refreshToken,
        refreshTokenHash,
    } = generateSessionTokens();

    const now = new Date();

    const absoluteExpiresAt = new Date(
        now.getTime() + 30 * 24 * 60 * 60 * 1000
    );

    const expiresAt = new Date(
        Math.min(
            now.getTime() + 7 * 24 * 60 * 60 * 1000,
            absoluteExpiresAt.getTime()
        )
    );

    const session = await prisma.session.create({
        data: {
            userId,
            refreshTokenHash,
            expiresAt,
            absoluteExpiresAt,
            lastSeenAt: now,
        },
    });

    return {
        session,
        refreshToken,
    };
}

export async function rotateSession(
    sessionId: string,
    expectedRefreshTokenHash: string,
    newRefreshTokenHash: string
) {
    const now = new Date();

    const session = await prisma.session.findFirst({
        where: {
            id: sessionId,
            refreshTokenHash: expectedRefreshTokenHash,
            expiresAt: { gt: now },
            absoluteExpiresAt: { gt: now },
        },
    });

    if (!session) {
        throw new AuthError("Invalid or expired refresh token.", 401);
    }

    const slidingExpiresAt = new Date(
        now.getTime() + 7 * 24 * 60 * 60 * 1000
    );

    const expiresAt = new Date(
        Math.min(
            slidingExpiresAt.getTime(),
            session.absoluteExpiresAt.getTime()
        )
    );

    const result = await prisma.session.updateMany({
        where: {
            id: sessionId,
            refreshTokenHash: expectedRefreshTokenHash,
            expiresAt: { gt: now },
            absoluteExpiresAt: { gt: now },
        },
        data: {
            refreshTokenHash: newRefreshTokenHash,
            expiresAt,
            lastSeenAt: now,
        },
    }); 

    if (result.count !== 1) {
        throw new AuthError("Invalid or expired refresh token.", 401);
    }
}