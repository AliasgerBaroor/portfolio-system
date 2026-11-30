"use client";

import { useState } from "react";

import {
    useAssets,
    useUploadAsset,
    useDeleteAsset,
} from "@/lib/queries/assets/assets.queries";

import type {
    Asset,
    AssetCategory,
} from "@/types/asset.types";

interface UseAssetsPageParams {
    applicationId: string | null;
    environmentId: string | null;
}

export function useAssetsPage({
    applicationId,
    environmentId,
}: UseAssetsPageParams) {
    const [page, setPage] = useState(1);
    const [limit] = useState(20);

    const [selectedAsset, setSelectedAsset] =
        useState<Asset | null>(null);

    const [assetType, setAssetType] =
        useState<AssetCategory | "ALL">("ALL");

    const [assetStatus, setAssetStatus] =
        useState<string>("ALL");

    const scope = {
        applicationId,
        environmentId,
    };

    const assetsQuery = useAssets(scope, {
        page,
        limit,
    });

    const uploadMutation = useUploadAsset();
    const deleteMutation = useDeleteAsset();

    return {
        assets: assetsQuery.data?.assets ?? [],
        pagination: assetsQuery.data?.pagination,

        loading: assetsQuery.isLoading,
        error: assetsQuery.error,

        selectedAsset,
        setSelectedAsset,

        assetType,
        setAssetType,

        assetStatus,
        setAssetStatus,

        page,
        setPage,

        uploadAsset: uploadMutation.mutateAsync,
        uploading: uploadMutation.isPending,

        deleteAsset: deleteMutation.mutateAsync,
        deleting: deleteMutation.isPending,

        refreshAssets: assetsQuery.refetch,
    };
}