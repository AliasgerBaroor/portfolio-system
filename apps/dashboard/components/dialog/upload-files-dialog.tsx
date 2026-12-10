
"use client";

import { useMemo, useState } from "react";

import { Dropzone } from "@/components/upload/dropzone";
import { useApplicationEnvironments } from "@/lib/queries/environments/environments.queries";
import { Button } from "@workspace/ui/components/button";
import { fileColourMap } from "@/constants/file-colour";
import { SupportedFileType } from "@/types/constants";
import {getTextColor} from "@workspace/ui/lib/get-forground-color"
import { useAuth } from "@/contexts/auth-context";
import { getUserInitials } from "@/lib/get-user-intials";

interface UploadFilesDialogProps {
    workspaceId: string;
    applicationId: string;
    applicationName: string;
    environmentId: string;
    onClose: () => void;
}

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_FILE_SIZE = 25 * 1024 * 1024;

const allowedMimeTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "application/pdf",
    "text/plain",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/csv",
]);

function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileError(file: File) {
    if (!allowedMimeTypes.has(file.type)) {
        return "This file type is not supported.";
    }

    const isImage = file.type.startsWith("image/");
    const maxSize = isImage ? MAX_IMAGE_SIZE : MAX_FILE_SIZE;

    if (file.size > maxSize) {
        return `File exceeds the ${isImage ? "10 MB" : "25 MB"} limit.`;
    }

    return null;
}

export default function UploadFilesDialog({
    workspaceId,
    applicationId,
    applicationName,
    environmentId,
    onClose,
}: UploadFilesDialogProps) {
        const { user } = useAuth();
    
    const [files, setFiles] = useState<File[]>([]);

    const { data: environments = [] } = useApplicationEnvironments(
        workspaceId,
        applicationId
    );

    const environment = environments.find(
        (item) => item.id === environmentId
    );

    const fileEntries = useMemo(
        () =>
            files.map((file, index) => ({
                file,
                index,
                error: getFileError(file),
            })),
        [files]
    );

    function addFiles(selectedFiles: File[]) {
        setFiles((current) => {
            const existing = new Set(
                current.map((file) => `${file.name}:${file.size}:${file.lastModified}`)
            );

            const newFiles = selectedFiles.filter((file) => {
                const key = `${file.name}:${file.size}:${file.lastModified}`;
                if (existing.has(key)) return false;
                existing.add(key);
                return true;
            });

            return [...current, ...newFiles];
        });
    }

    function removeFile(index: number) {
        setFiles((current) => current.filter((_, i) => i !== index));
    }

    const invalidCount = fileEntries.filter((entry) => entry.error).length;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="upload-files-title"
                className="w-full max-w-xl overflow-hidden rounded-xl border-2 border-[#221E15] bg-white shadow-[6px_6px_0_#221E15]"
            >
                <header className="flex items-center justify-between border-b-2 border-[#221E15] px-6 py-5">
                    <div>
                        <h2
                            id="upload-files-title"
                            className="text-xl font-semibold text-[#221E15]"
                        >
                            Upload files
                        </h2>
                        <p className="mt-1 text-sm text-[#221E15]/60">
                            Add files to your application assets.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="text-2xl text-[#221E15]/60 hover:text-[#221E15]"
                    >
                        ×
                    </button>
                </header>

                <div className="max-h-[65vh] space-y-5 overflow-y-auto px-6 py-6">
                    <div className="rounded-lg border border-[#DED7C8] bg-[#F3EEE2] p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#221E15]/50">
                            Destination
                        </p>
                        <p className="mt-2 text-sm font-semibold text-[#221E15]">
                            {applicationName} / assets
                        </p>
                        <div className="flex gap-1 items-center mt-1">
                        <p className="text-sm text-[#221E15]/65">
                            Environment:
                        </p>
                        <p className="text-sm font-medium text-[#221E15]">{environment?.name ?? "Loading..."}
                        </p>
                        </div>
                    </div>

                    <Dropzone
                        title="Drop files here"
                        description="or choose multiple files from your device"
                        onFilesSelected={addFiles}
                        multiple
                        accept={[
                            "image/jpeg",
                            "image/png",
                            "image/webp",
                            "image/gif",
                            "application/pdf",
                            "text/plain",
                            ".docx",
                            ".xlsx",
                            ".csv",
                        ].join(",")}
                    />

                    <div>
                        <div className="mb-3 flex items-center justify-between border-t-1 pt-3 border-[#DED7C8]">
                            <h3 className="text-sm font-semibold text-[#221E15]">
                                Selected files
                            </h3>
                            <span className="text-xs text-[#221E15]/55">
                                {files.length} {files.length === 1 ? "file" : "files"}
                            </span>
                        </div>

                        {files.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-[#DED7C8] px-4 py-6 text-center text-sm text-[#221E15]/50">
                                No files selected yet.
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {fileEntries.map(({ file, index, error }) => {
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

                                    const rawType = mimeTypeMap[file.type] ?? "string";

                                    const type = rawType === "string" ? "FILE" : rawType.toUpperCase();

                                    const bgColour = fileColourMap[rawType];
                                    
                                    const fileName = file.name;
                                    const extension = fileName.includes(".")
                                        ? fileName.slice(fileName.lastIndexOf("."))
                                        : "";

                                    const nameWithoutExtension = extension
                                        ? fileName.slice(0, -extension.length)
                                        : fileName;

                                    const displayName =
                                        nameWithoutExtension.length > 30
                                            ? `${nameWithoutExtension.slice(0, 30)}...`
                                            : fileName;
                                            
                                    return (
                                        <div
                                            key={`${file.name}-${file.lastModified}-${index}`}
                                            className="flex items-start gap-3 border-b-1 border-[#DED7C8] p-3"
                                        >
                                            <div
                                                style={{ backgroundColor: bgColour,
                                                    color: getTextColor(bgColour),
                                                    }}
                                                className="flex size-10 shrink-0 items-center justify-center rounded-[8px] text-xs font-semibold text-[#221E15]"
                                            >
                                                {type}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium text-[#221E15]">
                                                    {displayName}
                                                </p>
                                                <p className="mt-1 text-xs text-[#221E15]/55">
                                                    {formatFileSize(file.size)}
                                                </p>
                                                {error && (
                                                    <p className="mt-1 text-xs text-red-600">
                                                        {error}
                                                    </p>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => removeFile(index)}
                                                aria-label={`Remove ${file.name}`}
                                                className="shrink-0 px-1 text-2xl text-[#221E15]/45 hover:text-[#FFB801]"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>

                    {invalidCount > 0 && (
                        <p className="text-xs text-red-600">
                            {invalidCount} file(s) cannot be uploaded because their
                            type or size is not supported.
                        </p>
                    )}
                </div>

                <footer className="flex items-center justify-between border-t-2 border-[#221E15] px-6 py-4">
                    <div className="flex gap-1 items-center">
                    <p className="text-md text-[#221E15]/55">
                        Uploading as
                    </p>
                        <p className="text-md font-semibold text-[#221E15]/55">
                        {user?.displayName} ({getUserInitials(user?.fullName ?? "")})
                    </p>
                    </div>

                    <div className="flex gap-3">
                        <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={onClose}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={onClose}
                            disabled={files.length === 0 || invalidCount > 0}
                        >
                            {"Upload" + (files.length >= 0 && ` ${files.length} ${files.length === 1 ? "file" : "files"}`)}
                        </Button>
                    </div>
                </footer> 
            </div>
        </div>
    );
}
