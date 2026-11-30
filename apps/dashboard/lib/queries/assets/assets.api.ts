
import api from "@/lib/api";

import type {
    Asset,
    AssetCategory,
    AssetDeleteResponse,
    AssetDownload,
    AssetDownloadResponse,
    AssetListResponse,
    AssetListResult,
    AssetResponse,
    AssetUploadResponse,
    ListAssetsParams,
} from "@/types/asset.types";

interface AssetScope {
    applicationId: string;
    environmentId: string;
}

function getAssetsPath({
    applicationId,
    environmentId,
}: AssetScope) {
    return `/dashboard/applications/${applicationId}/environments/${environmentId}/assets`;
}

export async function getAssets(
    scope: AssetScope,
    params: ListAssetsParams,
    signal?: AbortSignal
): Promise<AssetListResult> {
    const response = await api.get<AssetListResponse>(
        getAssetsPath(scope),
        { params, signal }
    );

    if (!response.data.success) {
        throw new Error(
            response.data.message || "Failed to load assets."
        );
    }

    return {
        assets: response.data.assets ?? [],
        pagination: response.data.pagination,
    };
}

export async function getAsset(
    scope: AssetScope & { assetId: string },
    signal?: AbortSignal
): Promise<Asset> {
    const response = await api.get<AssetResponse>(
        `${getAssetsPath(scope)}/${scope.assetId}`,
        { signal }
    );

    if (!response.data.success) {
        throw new Error(
            response.data.message || "Failed to load asset."
        );
    }

    return response.data.asset;
}

export async function getAssetDownload(
    scope: AssetScope & { assetId: string },
    signal?: AbortSignal
): Promise<AssetDownload> {
    const response = await api.get<AssetDownloadResponse>(
        `${getAssetsPath(scope)}/${scope.assetId}/download`,
        { signal }
    );

    if (!response.data.success) {
        throw new Error(
            response.data.message || "Failed to generate asset URL."
        );
    }

    return response.data.download;
}

interface UploadAssetInput extends AssetScope {
    file: File;
    category: AssetCategory;
}

export async function uploadAsset({
    applicationId,
    environmentId,
    file,
    category,
}: UploadAssetInput): Promise<Asset> {
    const formData = new FormData();

    formData.append("file", file);
    formData.append("category", category);

    const response = await api.post<AssetUploadResponse>(
        getAssetsPath({ applicationId, environmentId }),
        formData
    );

    if (!response.data.success) {
        throw new Error(
            response.data.message || "Failed to upload asset."
        );
    }

    return response.data.asset;
}

interface DeleteAssetInput extends AssetScope {
    assetId: string;
}

export async function deleteAsset({
    applicationId,
    environmentId,
    assetId,
}: DeleteAssetInput): Promise<Asset> {
    const response = await api.delete<AssetDeleteResponse>(
        `${getAssetsPath({ applicationId, environmentId })}/${assetId}`
    );

    if (!response.data.success) {
        throw new Error(
            response.data.message || "Failed to delete asset."
        );
    }

    return response.data.asset;
}
