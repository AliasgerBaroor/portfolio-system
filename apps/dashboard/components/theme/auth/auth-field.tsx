import type { ReactNode } from "react";
import { Field } from "@workspace/ui/components/field";

export function AuthField({ id, label, children, description }: {
    id: string;
    label: string;
    children: ReactNode;
    description?: string;
}) {
    return (
        <Field>
            <label htmlFor={id} className="text-sm font-medium">{label}</label>
            {children}
            {description && (
                <p className="text-xs text-muted-foreground">{description}</p>
            )}
        </Field>
    );
}
