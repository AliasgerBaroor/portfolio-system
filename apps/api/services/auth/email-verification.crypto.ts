
import {
    createHmac,
    randomInt,
    timingSafeEqual,
} from "node:crypto";

function getVerificationSecret() {
    const secret = process.env.EMAIL_VERIFICATION_SECRET;

    if (!secret) {
        throw new Error(
            "EMAIL_VERIFICATION_SECRET is not configured.",
        );
    }

    return secret;
}

export function generateVerificationCode(): string {
    return randomInt(0, 1_000_000)
        .toString()
        .padStart(6, "0");
}

export function hashVerificationCode(
    userId: string,
    code: string,
): string {
    return createHmac(
        "sha256",
        getVerificationSecret(),
    )
        .update(`${userId}:${code}`)
        .digest("hex");
}

export function verifyVerificationCode(
    userId: string,
    code: string,
    storedHash: string,
): boolean {
    const submittedHash = Buffer.from(
        hashVerificationCode(userId, code),
        "hex",
    );

    const expectedHash = Buffer.from(storedHash, "hex");

    if (submittedHash.length !== expectedHash.length) {
        return false;
    }

    return timingSafeEqual(submittedHash, expectedHash);
}
