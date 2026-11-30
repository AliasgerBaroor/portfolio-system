
"use client";

import { cn } from "@workspace/ui/lib/utils";
import { useEffect, useState } from "react";

interface AssetCardProps {
    asset: {
        id: string;
        originalFilename: string;
        mimeType: string;
        sizeBytes: number;
        status: string;
        createdAt: string | Date;
    };
    previewUrl?: string | null;
    onClick?: () => void;
}

const FILE_TYPES = {
    image: {
        label: "IMAGE",
        color: "bg-[#8979EF]",
    },
    video: {
        label: "VIDEO",
        color: "bg-[#398DD0]",
    },
    audio: {
        label: "AUDIO",
        color: "bg-[#D5A34E]",
    },
    pdf: {
        label: "PDF",
        color: "bg-[#8D8C87]",
    },
    document: {
        label: "DOCUMENT",
        color: "bg-[#648F9C]",
    },
    default: {
        label: "FILE",
        color: "bg-[#8D8C87]",
    },
} as const;

function getFileType(mimeType: string) {
    if (mimeType.startsWith("image/")) return FILE_TYPES.image;
    if (mimeType.startsWith("video/")) return FILE_TYPES.video;
    if (mimeType.startsWith("audio/")) return FILE_TYPES.audio;
    if (mimeType === "application/pdf") return FILE_TYPES.pdf;

    if (
        mimeType.includes("document") ||
        mimeType.includes("word") ||
        mimeType.includes("spreadsheet")
    ) {
        return FILE_TYPES.document;
    }

    return FILE_TYPES.default;
}

function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;

    const units = ["kB", "MB", "GB"];
    let size = bytes / 1024;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
        size /= 1024;
        unitIndex++;
    }

    return `${Number(size.toFixed(1))} ${units[unitIndex]}`;
}

function formatStatus(status: string) {
    return status.toLowerCase().replaceAll("_", " ");
}

function getStatusStyles(status: string) {
    switch (status) {
        case "READY":
            return "border-[#278A45] bg-[#E2F4E7] text-[#278A45]";

        case "UPLOADING":
            return "border-[#C78B20] bg-[#FFF1D1] text-[#9A650A]";

        case "FAILED":
            return "border-[#E84D37] bg-[#FCE7E3] text-[#E84D37]";

        default:
            return "border-[#77736C] bg-[#F0EFEC] text-[#77736C]";
    }
}

export function AssetCard({
    asset,
    previewUrl,
    onClick,
}: AssetCardProps) {
    const fileType = getFileType(asset.mimeType);
    const [previewFailed, setPreviewFailed] = useState(false);

    useEffect(() => {
        setPreviewFailed(false);
    }, [previewUrl]);

    const showImage =
        asset.mimeType.startsWith("image/") &&
        Boolean(previewUrl) &&
        !previewFailed;

    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "group w-full overflow-hidden rounded-[26px]",
                "border-[4px] border-[#221E15] bg-white text-left",
                "shadow-[0_8px_0_#221E15]",
                "transition-transform duration-150",
                "hover:-translate-y-1 hover:shadow-[0_10px_0_#221E15]",
                "active:translate-y-1 active:shadow-[0_4px_0_#221E15]",
                "focus-visible:outline-2 focus-visible:outline-offset-4",
                "focus-visible:outline-[#FFB801]"
            )}
        >
            {/* Preview */}
            <div
                className={cn(
                    "relative aspect-[1.4/1] w-full overflow-hidden",
                    "flex items-center justify-center",
                    fileType.color
                )}
            >
                {showImage ? (
                    <img
                        src={previewUrl!}
                        alt={asset.originalFilename}
                        className="h-full w-full object-cover"
                        onError={() => setPreviewFailed(true)}
                    />
                ) : (
                    <span className="text-2xl font-bold text-white">
                        {fileType.label}
                    </span>
                )}
            </div>

            {/* Metadata */}
            <div className="min-h-[112px] bg-white p-5">
                <h3
                    className="line-clamp-2 min-h-12 break-words text-xl font-bold leading-snug text-[#221E15]"
                    title={asset.originalFilename}
                >
                    {asset.originalFilename}
                </h3>

                <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-lg text-[#77736C]">
                        {formatFileSize(asset.sizeBytes)}
                    </span>

                    <span
                        className={cn(
                            "shrink-0 rounded-full border-2 px-4 py-1.5",
                            "text-sm font-semibold capitalize",
                            getStatusStyles(asset.status)
                        )}
                    >
                        {formatStatus(asset.status)}
                    </span>
                </div>
            </div>
        </button>
    );
}
