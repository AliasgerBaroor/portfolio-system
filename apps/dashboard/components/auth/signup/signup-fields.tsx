import { FieldGroup } from "@workspace/ui/components/field";
import type { SignupRequest } from "@/types/auth";
import { AuthField } from "@/components/theme/auth/auth-field";
import { AuthInput } from "@/components/theme/auth/auth-input";

type SignupFieldsProps = {
    values: SignupRequest;
    onChange: (field: keyof SignupRequest, value: string) => void;
    disabled: boolean;
};

export function SignupFields({ values, onChange, disabled }: SignupFieldsProps) {
    return (
        <FieldGroup className="gap-4">
            <AuthField id="signup-full-name" label="Full name">
                <AuthInput id="signup-full-name" autoComplete="name"
                    placeholder="Your full name" value={values.fullName}
                    onChange={(e) => onChange("fullName", e.target.value)}
                    disabled={disabled} required minLength={2} maxLength={100} />
            </AuthField>

            <AuthField id="signup-display-name" label="Display name">
                <AuthInput id="signup-display-name" autoComplete="nickname"
                    placeholder="How should we address you?" value={values.displayName}
                    onChange={(e) => onChange("displayName", e.target.value)}
                    disabled={disabled} required minLength={2} maxLength={50} />
            </AuthField>

            <AuthField id="signup-username" label="Username">
                <AuthInput id="signup-username" autoComplete="username"
                    placeholder="Choose a username" value={values.username}
                    onChange={(e) => onChange("username", e.target.value)}
                    disabled={disabled} required minLength={3} maxLength={30} />
            </AuthField>

            <AuthField id="signup-email" label="Email address">
                <AuthInput id="signup-email" type="email" autoComplete="email"
                    placeholder="you@example.com" value={values.email}
                    onChange={(e) => onChange("email", e.target.value)}
                    disabled={disabled} required />
            </AuthField>

            <AuthField id="signup-password" label="Password"
                description="Use at least 8 characters.">
                <AuthInput id="signup-password" type="password"
                    autoComplete="new-password" placeholder="Create a password"
                    value={values.password}
                    onChange={(e) => onChange("password", e.target.value)}
                    disabled={disabled} required minLength={8} maxLength={128} />
            </AuthField>
        </FieldGroup>
    );
}
