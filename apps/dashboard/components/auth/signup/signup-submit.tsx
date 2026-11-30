import { AuthButton } from "@/components/theme/auth/auth-button";
import { Rocket } from "lucide-react";

export function SignupSubmit({ loading }: { loading: boolean }) {
    return (
        
        <AuthButton type="submit" size="sm" disabled={loading}>
            <Rocket width={8} height={8} /> {loading ? "Creating account..." : "Create account"}
        </AuthButton>
    );
}
