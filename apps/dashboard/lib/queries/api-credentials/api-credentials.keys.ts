export const apiCredentialKeys = {
    all: ["api-credentials"] as const,

    lists: () => [...apiCredentialKeys.all, "list"] as const,

    list: (
        workspaceId: string,
        applicationId: string,
        environmentId: string
    ) =>
        [
            ...apiCredentialKeys.lists(),
            workspaceId,
            applicationId,
            environmentId,
        ] as const,
};