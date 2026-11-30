
import { z } from "zod";

import {
    APPLICATION_CREDENTIAL_SCOPES,
    type ApplicationCredentialScope,
} from "../../permissions/application-credential.permissions";

const applicationCredentialScopeValues = Object.values(
    APPLICATION_CREDENTIAL_SCOPES
) as [
        ApplicationCredentialScope,
        ...ApplicationCredentialScope[],
    ];

export const ApplicationCredentialScopeSchema = z.enum(
    applicationCredentialScopeValues
);

export const CreateApplicationCredentialSchema = z.object({
    name: z.string().trim().min(2).max(50),

    description: z.string().max(500).nullable().optional(),

    scopes: z
        .array(ApplicationCredentialScopeSchema)
        .min(1)
        .max(applicationCredentialScopeValues.length)
        .refine(
            (scopes) => new Set(scopes).size === scopes.length,
            "Duplicate scopes are not allowed"
        ),

    expiresAt: z
        .string()
        .datetime({ offset: true })
        .nullable()
        .optional(),
});
