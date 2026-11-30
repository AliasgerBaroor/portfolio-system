
import { Resend } from "resend";

interface SendEmailInput {
    to: string | string[];
    subject: string;
    html: string;
    text?: string;
}

let resend: Resend | null = null;

function getResendClient() {
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
        throw new Error("RESEND_API_KEY is not configured.");
    }

    if (!resend) {
        resend = new Resend(apiKey);
    }

    return resend;
}

export async function sendEmail(input: SendEmailInput) {
    const from = process.env.EMAIL_FROM;

    if (!from) {
        throw new Error("EMAIL_FROM is not configured.");
    }

    const client = getResendClient();

    const { data, error } = await client.emails.send({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
    });

    if (error) {
        console.error("Email delivery failed:", error.message);
        throw new Error("Failed to send email.");
    }

    return {
        id: data.id,
    };
}
