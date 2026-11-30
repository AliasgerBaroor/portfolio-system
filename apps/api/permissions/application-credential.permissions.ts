export const APPLICATION_CREDENTIAL_SCOPES = {
    CONTENT_MODELS_READ: "content.models.read",
    CONTENT_MODELS_WRITE: "content.models.write",

    CONTENT_FIELDS_READ: "content.fields.read",
    CONTENT_FIELDS_WRITE: "content.fields.write",

    CONTENT_ENTRIES_READ: "content.entries.read",
    CONTENT_ENTRIES_WRITE: "content.entries.write",
    CONTENT_ENTRIES_PUBLISH: "content.entries.publish",

    ASSETS_READ: "assets.read",
    ASSETS_WRITE: "assets.write",
} as const;

export type ApplicationCredentialScope =
    (typeof APPLICATION_CREDENTIAL_SCOPES)[keyof typeof APPLICATION_CREDENTIAL_SCOPES];