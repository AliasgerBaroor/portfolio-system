
import "dotenv/config";

import { sendEmail } from "../services/email/email.service";

async function main() {
    const recipient = process.argv[2];

    if (!recipient) {
        throw new Error("Provide a recipient email address.");
    }

    const result = await sendEmail({
        to: recipient,
        subject: "Logifex email delivery test",
        html: `
            <h2>Email delivery is working!</h2>
            <p>Your Logifex email infrastructure is successfully connected to Resend.</p>
        `,
        text: "Email delivery is working! Your Logifex email infrastructure is connected to Resend.",
    });

    console.log("Email sent successfully:", result.id);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
