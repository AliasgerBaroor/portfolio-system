
import { prisma } from "../../lib/prisma";
import { hashToken } from "../../lib/hash";
import { signAccessToken } from "../../lib/jwt";
import { generateSessionTokens } from "../../lib/session";

import { rotateSession } from "./session.service";
import { AuthError } from "../../lib/auth-error";

export async function refreshUserSession(
    refreshToken: string
) {
    const refreshTokenHash = hashToken(refreshToken);

    const existingSession = await prisma.session.findUnique({
        where: {
            refreshTokenHash,
        },
        include: {
            user: true,
        },
    });

    if (!existingSession) {
        throw new AuthError("Invalid refresh token.", 401);
    }

    const now = new Date();

    if (
        existingSession.expiresAt <= now ||
        existingSession.absoluteExpiresAt <= now
    ) {
        await prisma.session.deleteMany({
            where: {
                id: existingSession.id,
                refreshTokenHash,
            },
        });

        throw new AuthError("Session expired.", 401);
    }

    if (
        !existingSession.user.isActive ||
        existingSession.user.deletedAt
    ) {
        throw new AuthError("Account disabled.", 401);
    }

    const {
        refreshToken: newRefreshToken,
        refreshTokenHash: newRefreshTokenHash,
    } = generateSessionTokens();

    await rotateSession(
        existingSession.id,
        refreshTokenHash,
        newRefreshTokenHash
    );

    const accessToken = signAccessToken({
        userId: existingSession.user.id,
        role: existingSession.user.role,
    });

    return {
        accessToken,
        refreshToken: newRefreshToken,
        sessionId: existingSession.id,
        user: {
            id: existingSession.user.id,
            email: existingSession.user.email,
            displayName: existingSession.user.displayName,
            role: existingSession.user.role,
        },
    };
}
