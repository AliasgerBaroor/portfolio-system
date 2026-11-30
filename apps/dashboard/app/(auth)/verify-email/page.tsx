import GuestRoute from "@/components/auth/GuestRoute";
import { VerificationForm } from "@/components/auth/verification/verification-form";

export default function VerifyEmailPage() {
    return (
        <GuestRoute>
            <VerificationForm />
        </GuestRoute>
    );
}
