
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { verifyVerificationCode } from "./email-verification.crypto";
import { EmailVerificationError } from "./email-verification.service";
import { createWorkspaceInTransaction } from "../workspace/workspace.service";

const MAX_ATTEMPTS = 5;

export async function confirmEmailVerification(
    userId: string,
    code: string,
) {
    if (!/^\d{6}$/.test(code)) {
        throw new EmailVerificationError(
            "Enter a valid six-digit verification code.",
            400,
        );
    }

    const now = new Date();

    let result;

    try {
        result = await prisma.$transaction(
            async (tx) => {
                const user = await tx.user.findUnique({
                    where: { id: userId },
                    select: {
                        id: true,
                        emailVerifiedAt: true,
                    },
                });

                if (!user) {
                    return "USER_NOT_FOUND" as const;
                }

                if (user.emailVerifiedAt) {
                    return "ALREADY_VERIFIED" as const;
                }

                const verification =
                    await tx.emailVerification.findUnique({
                        where: { userId },
                    });

                if (!verification || verification.consumedAt) {
                    return "CODE_NOT_FOUND" as const;
                }

                if (verification.expiresAt <= now) {
                    return "CODE_EXPIRED" as const;
                }

                if (verification.attempts >= MAX_ATTEMPTS) {
                    return "ATTEMPTS_EXCEEDED" as const;
                }

                const isValid = verifyVerificationCode(
                    userId,
                    code,
                    verification.codeHash,
                );

                if (!isValid) {
                    await tx.emailVerification.updateMany({
                        where: {
                            userId,
                            consumedAt: null,
                            expiresAt: { gt: now },
                            attempts: { lt: MAX_ATTEMPTS },
                        },
                        data: {
                            attempts: { increment: 1 },
                        },
                    });

                    return "INVALID_CODE" as const;
                }

                const consumed = await tx.emailVerification.updateMany({
                    where: {
                        userId,
                        codeHash: verification.codeHash,
                        consumedAt: null,
                        expiresAt: { gt: now },
                        attempts: { lt: MAX_ATTEMPTS },
                    },
                    data: {
                        consumedAt: now,
                    },
                });

                if (consumed.count !== 1) {
                    return "CODE_ALREADY_USED" as const;
                }

                const updatedUser = await tx.user.updateMany({
                    where: {
                        id: userId,
                        emailVerifiedAt: null,
                    },
                    data: {
                        emailVerifiedAt: now,
                    },
                });

                if (updatedUser.count !== 1) {
                    return "ALREADY_VERIFIED" as const;
                }

                // Provision the default workspace in this same transaction.
                await createWorkspaceInTransaction(tx, userId, {
                    name: "Personal Workspace",
                    description:
                        "Your personal workspace for managing applications and projects.",
                });

                return "VERIFIED" as const;
            },
            {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            },
        );
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2034"
        ) {
            throw new EmailVerificationError(
                "Verification is already being processed. Please try again.",
                409,
            );
        }

        throw error;
    }

    switch (result) {
        case "VERIFIED":
            return {
                message: "Email address verified successfully.",
            };

        case "USER_NOT_FOUND":
            throw new EmailVerificationError("User not found.", 404);

        case "ALREADY_VERIFIED":
            throw new EmailVerificationError(
                "Your email address is already verified.",
                409,
            );

        case "CODE_NOT_FOUND":
            throw new EmailVerificationError(
                "No active verification code found. Request a new code.",
                400,
            );

        case "CODE_EXPIRED":
            throw new EmailVerificationError(
                "Your verification code has expired. Request a new code.",
                400,
            );

        case "ATTEMPTS_EXCEEDED":
            throw new EmailVerificationError(
                "Too many incorrect attempts. Request a new code.",
                409,
            );

        case "INVALID_CODE":
            throw new EmailVerificationError(
                "Incorrect verification code.",
                400,
            );

        case "CODE_ALREADY_USED":
            throw new EmailVerificationError(
                "This verification code has already been used.",
                409,
            );
    }
}
