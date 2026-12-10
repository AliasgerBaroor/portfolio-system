export const contentModelKeys = {
    all: ["content-models"] as const,

    lists: () => [...contentModelKeys.all, "list"] as const,

    list: (applicationId: string) =>
        [...contentModelKeys.lists(), applicationId] as const,

    details: () => [...contentModelKeys.all, "detail"] as const,

    detail: (applicationId: string, modelId: string) =>
        [...contentModelKeys.details(), applicationId, modelId] as const,
};