import { prisma } from "../../lib/prisma";
import { verifyPassword } from "../../lib/bcrypt";
import { signAccessToken } from "../../lib/jwt";

import { createSession } from "./session.service";
import { AuthError } from "../../lib/auth-error";
import { ensureDefaultWorkspace } from "../workspace/workspace.service";

export async function loginUser(
    email: string,
    password: string
) {
    const user = await prisma.user.findUnique({
        where: {
            email,
        },
    });

    if (!user) {
        throw new AuthError("Invalid email or password.", 401);
    }

    if (!user.isActive || user.deletedAt) {
        throw new AuthError("Account disabled.", 401);
    }

    const validPassword = await verifyPassword(
        password,
        user.passwordHash
    );

    if (!validPassword) {
        throw new AuthError("Invalid email or password.", 401);
    }

    if (!user.emailVerifiedAt) {
        throw new AuthError(
            "Please verify your email address before logging in.",
            403
        );
    }

    await ensureDefaultWorkspace(user.id);

    
    const { session, refreshToken } =
        await createSession(user.id);

    await prisma.user.update({
        where: {
            id: user.id,
        },
        data: {
            lastLoginAt: new Date(),
        },
    });

    const accessToken = signAccessToken({
        userId: user.id,
        role: user.role,
    });

    return {
        accessToken,
        refreshToken,
        sessionId: session.id,

        user: {
            id: user.id,
            email: user.email,
            displayName: user.displayName,
            role: user.role,
        },
    };
}