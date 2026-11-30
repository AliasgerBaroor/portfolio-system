export const applicationKeys = {
    all: ["applications"] as const,

    lists: () => [...applicationKeys.all, "list"] as const,

    list: (workspaceId: string) =>
        [...applicationKeys.lists(), workspaceId] as const,
};