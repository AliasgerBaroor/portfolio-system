"use client";

import { useState } from "react";

interface AssetPreviewProps {
    filename: string;
    mimeType: string;
    previewUrl?: string | null;
}

export function AssetPreview({
    filename,
    mimeType,
    previewUrl,
}: AssetPreviewProps) {
    const [failed, setFailed] = useState(false);

    const isImage = mimeType.startsWith("image/");

    if (isImage && previewUrl && !failed) {
        return (
            <div className="flex max-h-[420px] min-h-[220px] items-center justify-center overflow-hidden rounded-xl bg-[#F3EEE2]">
                <img
                    src={previewUrl}
                    alt={filename}
                    className="max-h-[420px] w-full object-contain"
                    onError={() => setFailed(true)}
                />
            </div>
        );
    }

    return (
        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl bg-[#F3EEE2] p-8 text-center">
            <span className="text-3xl font-bold text-[#221E15]">
                {isImage ? "IMAGE" : "FILE"}
            </span>
            <p className="mt-3 max-w-full break-all text-sm text-[#77736C]">
                {filename}
            </p>
        </div>
    );
}