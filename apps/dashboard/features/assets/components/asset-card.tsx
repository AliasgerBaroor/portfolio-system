
"use client";

import { fileColourMap } from "@/constants/file-colour";
import { SupportedFileType } from "@/types/constants";
import { cn } from "@workspace/ui/lib/utils";
import { useEffect, useState } from "react";
import { getStatusStyles } from "../utils/get-status-styles";
import { formatStatus } from "../utils/format-status";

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

const mimeTypeMap: Record<string, SupportedFileType> = {
    "image/png": "png",
    "image/jpeg": "jpeg",
    "image/webp": "webp",
    "image/gif": "gif",
    "application/pdf": "pdf",
    "text/plain": "text",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "text/csv": "csv",
};

function getFileType(mimeType: string) {
    const rawType = mimeTypeMap[mimeType] ?? "string";

    return {
        label: rawType === "string" ? "FILE" : rawType.toUpperCase(),
        color: fileColourMap[rawType],
    };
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

    const fileName = asset.originalFilename;

    const extension = fileName.includes(".")
        ? fileName.slice(fileName.lastIndexOf("."))
        : "";

    const nameWithoutExtension = extension
        ? fileName.slice(0, -extension.length)
        : fileName;

    const displayName =
        nameWithoutExtension.length > 20
            ? `${nameWithoutExtension.slice(0, 20)}…`
            : nameWithoutExtension;

    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "group w-full overflow-hidden rounded-[24px]",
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
                    "flex items-center justify-center"
                )}
                style={{ backgroundColor: fileType.color }}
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
                    title={displayName}
                >
                    {displayName}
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
