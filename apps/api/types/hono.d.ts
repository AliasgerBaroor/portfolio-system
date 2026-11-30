import type { UserRole } from "@prisma/client";

import type {
    ApplicationCredentialScope,
} from "../permissions/application-credential.permissions";

export interface AuthUser {
    id: string;
    email: string;
    username: string;
    displayName: string;
    fullName: string;
    avatar: string | null;
    role: UserRole;
    isActive: boolean;
    deletedAt: Date | null;
}

export type { ApplicationCredentialScope };

export interface AuthenticatedApplicationCredential {
    id: string;
    environmentId: string;
    applicationId: string;
    scopes: ApplicationCredentialScope[];
}

declare module "hono" {
    interface ContextVariableMap {
        user: AuthUser;
        applicationCredential: AuthenticatedApplicationCredential;
    }
}