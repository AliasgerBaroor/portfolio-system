import { AuthButton } from "@/components/theme/auth/auth-button";

export function VerificationSubmit({
    loading,
    disabled,
}: {
    loading: boolean;
    disabled: boolean;
}) {
    return (
        <AuthButton
            type="submit"
            disabled={disabled || loading}
        >
            {loading ? "Verifying..." : "Verify email"}
        </AuthButton>
    );
}
