
export type AssetStatus =
    | "UPLOADING"
    | "READY"
    | "FAILED"
    | "DELETING"
    | "DELETED";

export type AssetCategory = "IMAGE" | "FILE";

export interface Asset {
    id: string;
    environmentId: string;

    createdByUserId: string | null;
    createdByUser: {
        id: string;
        name: string;
    } | null;

    originalFilename: string;
    mimeType: string;
    sizeBytes: number;
    checksum: string | null;
    status: AssetStatus;
    createdAt: string;
}

export interface AssetPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface AssetListResponse {
    success: boolean;
    message?: string;
    assets: Asset[];
    pagination: AssetPagination;
}

export interface AssetResponse {
    success: boolean;
    message?: string;
    asset: Asset;
}

export interface AssetDownload {
    assetId: string;
    downloadUrl: string;
    expiresInSeconds: number;
    expiresAt: string;
}

export interface AssetDownloadResponse {
    success: boolean;
    message?: string;
    download: AssetDownload;
}

export interface AssetUploadResponse {
    success: boolean;
    message?: string;
    asset: Asset;
}

export interface AssetDeleteResponse {
    success: boolean;
    message: string;
    asset: Asset;
}

export interface ListAssetsParams {
    page: number;
    limit: number;
}

export interface AssetListResult {
    assets: Asset[];
    pagination: AssetPagination;
}