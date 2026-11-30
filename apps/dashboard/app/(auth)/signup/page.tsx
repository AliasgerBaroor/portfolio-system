import GuestRoute from "@/components/auth/GuestRoute";
import { SignupForm } from "@/components/auth/signup/signup-form";

export default function SignupPage() {
    return (
        <GuestRoute>
            <SignupForm />
        </GuestRoute>
    );
}
