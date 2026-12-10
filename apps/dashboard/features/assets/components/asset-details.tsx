"use client";

interface AssetDetailsProps {
    asset: {
        originalFilename: string;
        mimeType: string;
        sizeBytes: number;
        status: string;
        createdAt: string | Date;
    };
    environmentName?: string;
}

function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;

    const units = ["KB", "MB", "GB"];
    let size = bytes / 1024;
    let index = 0;

    while (size >= 1024 && index < units.length - 1) {
        size /= 1024;
        index++;
    }

    return `${size.toFixed(1)} ${units[index]}`;
}

function formatDate(value: string | Date) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Unknown";

    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

export function AssetDetails({ asset, environmentName }: AssetDetailsProps) {
    const details = [
        { label: "File name", value: asset.originalFilename },
        { label: "File type", value: asset.mimeType },
        { label: "File size", value: formatFileSize(asset.sizeBytes) },
        { label: "Uploaded by", value: asset.status },
        { label: "Uploaded", value: formatDate(asset.createdAt) },
        { label: "Environment", value: environmentName ?? "Unknown" },
    ];

    return (
        <div className="divide-y divide-[#221E15]/10">
            {details.map((detail) => (
                <div
                    key={detail.label}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
                >
                    <span className="shrink-0 text-sm text-[#77736C]">
                        {detail.label}
                    </span>
                    <span className="break-all text-sm font-semibold text-[#221E15] sm:text-right">
                        {detail.value}
                    </span>
                </div>
            ))}
        </div>
    );
}