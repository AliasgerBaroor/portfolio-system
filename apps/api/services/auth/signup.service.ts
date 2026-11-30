import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { hashPassword } from "../../lib/bcrypt";
import { sendEmailVerificationCode } from "./email-verification.service";
import { signEmailVerificationToken } from "../../lib/jwt";

interface SignupInput {
    email: string;
    password: string;
    username: string;
    fullName: string;
    displayName: string;
}

export class SignupError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 400 | 409 | 500,
    ) {
        super(message);
        this.name = "SignupError";
    }
}

export async function signupUser(input: SignupInput) {
    const passwordHash = await hashPassword(input.password);

    let user;

    try {
        user = await prisma.user.create({
            data: {
                email: input.email,
                passwordHash,
                username: input.username,
                fullName: input.fullName,
                displayName: input.displayName,
                role: UserRole.USER,
                emailVerifiedAt: null,
            },
            select: {
                id: true,
                email: true,
                username: true,
                displayName: true,
            },
        });
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            const target = error.meta?.target;

            const fields = Array.isArray(target)
                ? target.map(String)
                : typeof target === "string"
                    ? [target]
                    : [];

            if (fields.some((field) => field === "email" || field.includes("email_key"))) {
                throw new SignupError(
                    "An account with this email already exists.",
                    409,
                );
            }

            if (fields.some((field) => field === "username" || field.includes("username_key"))) {
                throw new SignupError(
                    "This username is already taken.",
                    409,
                );
            }

            throw new SignupError(
                "An account with these details already exists.",
                409,
            );
        }

        throw error;
    }

    let verificationEmailSent = false;

    try {
        await sendEmailVerificationCode(user.id);
        verificationEmailSent = true;
    } catch (error) {
        console.error("Signup verification email failed:", error);
    }

    const verificationToken = signEmailVerificationToken(user.id);

    return {
        message: verificationEmailSent
            ? "Account created. Check your email for the verification code."
            : "Account created, but the verification email could not be sent. Please request another verification email.",
        user,
        verificationToken,
        verificationEmailSent,
    };
}