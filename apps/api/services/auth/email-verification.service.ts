
import { Prisma } from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { sendEmail } from "../email/email.service";
import {
    generateVerificationCode,
    hashVerificationCode,
} from "./email-verification.crypto";

export class EmailVerificationError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 400 | 404 | 409 | 500,
    ) {
        super(message);
        this.name = "EmailVerificationError";
    }
}

const CODE_EXPIRY_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

export async function sendEmailVerificationCode(userId: string) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            email: true,
            emailVerifiedAt: true,
        },
    });

    if (!user) {
        throw new EmailVerificationError("User not found.", 404);
    }

    if (user.emailVerifiedAt) {
        throw new EmailVerificationError(
            "Your email address is already verified.",
            409,
        );
    }

    const code = generateVerificationCode();
    const codeHash = hashVerificationCode(user.id, code);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + CODE_EXPIRY_MS);

    try {
        await prisma.$transaction(
            async (tx) => {
                const existing = await tx.emailVerification.findUnique({
                    where: { userId },
                    select: { lastSentAt: true },
                });

                if (
                    existing &&
                    now.getTime() - existing.lastSentAt.getTime() <
                    RESEND_COOLDOWN_MS
                ) {
                    throw new EmailVerificationError(
                        "Please wait before requesting another verification code.",
                        409,
                    );
                }

                await tx.emailVerification.upsert({
                    where: { userId },
                    create: {
                        userId,
                        email: user.email,
                        codeHash,
                        expiresAt,
                        attempts: 0,
                        lastSentAt: now,
                    },
                    update: {
                        email: user.email,
                        codeHash,
                        expiresAt,
                        attempts: 0,
                        lastSentAt: now,
                        consumedAt: null,
                    },
                });
            },
            {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            },
        );
    } catch (error) {
        if (error instanceof EmailVerificationError) {
            throw error;
        }

        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2034"
        ) {
            throw new EmailVerificationError(
                "A verification request is already being processed. Please try again.",
                409,
            );
        }

        throw error;
    }

    try {
        await sendEmail({
            to: user.email,
            subject: "Verify your Logifex email address",
            html: `
                <h2>Verify your email address</h2>
                <p>Use this code to verify your Logifex account:</p>
                <h1 style="letter-spacing: 8px;">${code}</h1>
                <p>This code expires in 10 minutes.</p>
                <p>If you did not request this code, you can ignore this email.</p>
            `,
            text: `Your Logifex verification code is ${code}. It expires in 10 minutes.`,
        });
    } catch {
        await prisma.emailVerification.deleteMany({
            where: {
                userId,
                codeHash,
                consumedAt: null,
            },
        });

        throw new EmailVerificationError(
            "Unable to send the verification email. Please try again later.",
            500,
        );
    }

    return {
        message: "Verification code sent successfully.",
        expiresAt,
    };
}
