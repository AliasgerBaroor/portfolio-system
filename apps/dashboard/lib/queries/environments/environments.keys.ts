export const environmentKeys = {
    all: ["environments"] as const,

    lists: () => [...environmentKeys.all, "list"] as const,

    list: (workspaceId: string, applicationId: string) =>
        [
            ...environmentKeys.lists(),
            workspaceId,
            applicationId,
        ] as const,
};