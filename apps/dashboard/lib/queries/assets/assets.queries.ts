
import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import {
    deleteAsset,
    getAsset,
    getAssetDownload,
    getAssets,
    uploadAsset,
} from "./assets.api";

import { assetKeys } from "./assets.keys";

import type {
    AssetCategory,
    ListAssetsParams,
} from "@/types/asset.types";

interface AssetScope {
    applicationId: string | null;
    environmentId: string | null;
}

export function useAssets(
    scope: AssetScope,
    params: ListAssetsParams
) {
    return useQuery({
        queryKey: assetKeys.list(
            scope.applicationId ?? "",
            scope.environmentId ?? "",
            params
        ),
        queryFn: ({ signal }) =>
            getAssets(
                {
                    applicationId: scope.applicationId!,
                    environmentId: scope.environmentId!,
                },
                params,
                signal
            ),
        enabled: Boolean(
            scope.applicationId && scope.environmentId
        ),
    });
}

export function useAsset(
    scope: AssetScope & { assetId: string | null }
) {
    return useQuery({
        queryKey: assetKeys.detail(
            scope.applicationId ?? "",
            scope.environmentId ?? "",
            scope.assetId ?? ""
        ),
        queryFn: ({ signal }) =>
            getAsset(
                {
                    applicationId: scope.applicationId!,
                    environmentId: scope.environmentId!,
                    assetId: scope.assetId!,
                },
                signal
            ),
        enabled: Boolean(
            scope.applicationId &&
            scope.environmentId &&
            scope.assetId
        ),
    });
}

export function useAssetDownload(
    scope: AssetScope & {
        assetId: string | null;
        enabled?: boolean;
    }
) {
    return useQuery({
        queryKey: assetKeys.download(
            scope.applicationId ?? "",
            scope.environmentId ?? "",
            scope.assetId ?? ""
        ),
        queryFn: ({ signal }) =>
            getAssetDownload(
                {
                    applicationId: scope.applicationId!,
                    environmentId: scope.environmentId!,
                    assetId: scope.assetId!,
                },
                signal
            ),
        enabled: Boolean(
            scope.applicationId &&
            scope.environmentId &&
            scope.assetId &&
            scope.enabled
        ),
        staleTime: 45 * 1000,
    });
}

export interface UploadAssetVariables {
    applicationId: string;
    environmentId: string;
    file: File;
    category: AssetCategory;
}

export function useUploadAsset() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input: UploadAssetVariables) =>
            uploadAsset(input),

        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: [
                    ...assetKeys.lists(),
                    variables.applicationId,
                    variables.environmentId,
                ],
            });
        },
    });
}

export interface DeleteAssetVariables {
    applicationId: string;
    environmentId: string;
    assetId: string;
}

export function useDeleteAsset() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input: DeleteAssetVariables) =>
            deleteAsset(input),

        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: [
                    ...assetKeys.lists(),
                    variables.applicationId,
                    variables.environmentId,
                ],
            });

            queryClient.removeQueries({
                queryKey: assetKeys.detail(
                    variables.applicationId,
                    variables.environmentId,
                    variables.assetId
                ),
            });

            queryClient.removeQueries({
                queryKey: assetKeys.download(
                    variables.applicationId,
                    variables.environmentId,
                    variables.assetId
                ),
            });
        },
    });
}
