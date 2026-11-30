export type EnvironmentType =
    | "DEVELOPMENT"
    | "STAGING"
    | "PRODUCTION"
    | "CUSTOM";

export type EnvironmentStatus =
    | "ACTIVE"
    | "DISABLED"
    | "ARCHIVED";

export type ApplicationCredentialScope =
    // Content models
    | "content.models.read"
    | "content.models.write"

    // Content fields
    | "content.fields.read"
    | "content.fields.write"

    // Content entries
    | "content.entries.read"
    | "content.entries.write"
    | "content.entries.publish"

    // Assets
    | "assets.read"
    | "assets.write";
    
export interface ApiEnvironment {
    id: string;
    applicationId: string;
    name: string;
    slug: string;
    type: EnvironmentType;
    description: string | null;
    status: EnvironmentStatus;
}

export interface CreateApiCredentialPayload {
    name: string;
    description?: string | null;
    scopes: ApplicationCredentialScope[];
    expiresAt?: string | null;
}

// Matches the fields currently selected by the backend service.
export interface ApiCredential {
    id: string;
    environmentId: string;
    name: string;
    description: string | null;
    keyPrefix: string;
    scopes: ApplicationCredentialScope[];
    expiresAt: string | null;
    lastUsedAt: string | null;
    revokedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

// Derived frontend status, not a backend response field.
export type ApiCredentialStatus = "ACTIVE" | "REVOKED" | "EXPIRED";