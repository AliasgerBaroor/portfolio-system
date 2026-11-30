export const assetKeys = {
    all: ["assets"] as const,

    lists: () => [...assetKeys.all, "list"] as const,

    list: (
        applicationId: string,
        environmentId: string,
        params: { page: number; limit: number }
    ) =>
        [
            ...assetKeys.lists(),
            applicationId,
            environmentId,
            params,
        ] as const,

    details: () => [...assetKeys.all, "detail"] as const,

    detail: (
        applicationId: string,
        environmentId: string,
        assetId: string
    ) =>
        [
            ...assetKeys.details(),
            applicationId,
            environmentId,
            assetId,
        ] as const,

    downloads: () => [...assetKeys.all, "download"] as const,

    download: (
        applicationId: string,
        environmentId: string,
        assetId: string
    ) =>
        [
            ...assetKeys.downloads(),
            applicationId,
            environmentId,
            assetId,
        ] as const,
};