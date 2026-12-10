"use client";

import { useEffect } from "react";
import { AssetPreview } from "./asset-preview";
import { AssetDetails } from "./asset-details";
import type { Asset } from "@/types/asset.types";
import { cn } from "@workspace/ui/lib/utils";
import { getStatusStyles } from "../utils/get-status-styles";
import { formatStatus } from "../utils/format-status";
import { useApplicationEnvironments } from "@/lib/queries/environments/environments.queries";
import { useParams } from "next/navigation";

interface AssetDetailsDialogProps {
    asset: Asset;
    onClose: () => void;
    previewUrl?: string | null;
}

export function AssetDetailsDialog({
    asset,
    onClose,
    previewUrl,
}: AssetDetailsDialogProps) {
    const { applicationId, workspaceId } = useParams<{
        applicationId: string;
        workspaceId: string;
      }>();

    const {
        data: environments = [],
        isLoading: environmentsLoading,
        error: environmentsError,
    } = useApplicationEnvironments(workspaceId, applicationId);

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") onClose();
        }

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [onClose]);

    const environment = environments.find(
        (item) => item.id === asset.environmentId
    );

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border-[3px] border-[#221E15] bg-[#F3EEE2] p-5 shadow-[6px_6px_0_#221E15] sm:p-7">
                <div className="mb-5 flex items-start justify-between gap-4">
                    <div className="min-w-0 flex flex-col gap-2">
                        <h2 className="text-xl font-bold text-[#221E15]">
                            Asset details
                        </h2>
                        <div className="flex gap-2 items-center">
                        <p className="truncate text-lg text-[#77736C]">
                            {asset.originalFilename}
                        </p>
                         <span
                            className={cn(
                                "shrink-0 rounded-full border-2 px-2 py-1",
                                "text-xs font-semibold capitalize",
                                getStatusStyles(asset.status.replaceAll("_", " "))
                            )}
                            >
                            {formatStatus(asset.status.replaceAll("_", " "))}
                                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close asset details"
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#221E15] bg-white text-lg font-bold text-[#221E15] hover:bg-[#FFB801]"
                    >
                        ×
                    </button>
                </div>

                <AssetPreview
                    filename={asset.originalFilename}
                    mimeType={asset.mimeType}
                    previewUrl={previewUrl}
                />

                <div className="mt-5 rounded-md border-2 border-[#221E15]/15 bg-white px-4">
                    <AssetDetails asset={asset}
                        environmentName={
                            environmentsLoading
                                ? "Loading..."
                                : environment?.name ?? "Unknown"
                        } />
                </div>
            </div>
        </div>
    );
}