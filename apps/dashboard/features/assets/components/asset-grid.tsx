"use client";

import type { Asset } from "@/types/asset.types";
import { AssetCard } from "./asset-card";

interface AssetGridProps {
    assets: Asset[];
    loading?: boolean;
    onAssetClick: (asset: Asset) => void;
}

export function AssetGrid({
    assets,
    loading = false,
    onAssetClick,
}: AssetGridProps) {
    if (loading) {
        return (
            <div className="py-16 text-center text-[#77736C]">
                Loading assets...
            </div>
        );
    }

    if (!assets.length) {
        return (
            <div className="rounded-2xl border-2 border-dashed border-[#221E15]/30 bg-white px-6 py-16 text-center">
                <h3 className="text-lg font-bold text-[#221E15]">
                    No assets found
                </h3>
                <p className="mt-2 text-sm text-[#77736C]">
                    Try changing your filters or upload some files.
                </p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {assets.map((asset) => (
                <AssetCard
                    key={asset.id}
                    asset={asset}
                    onClick={() => onAssetClick(asset)}
                />
            ))}
        </div>
    );
}