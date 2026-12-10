
"use client";

import { useRef, useState } from "react";
import { ContentPanel } from "@workspace/ui/components/content-panel";

interface DropzoneProps {
    title: React.ReactNode;
    description?: React.ReactNode;
    onFilesSelected: (files: File[]) => void;
    multiple?: boolean;
    accept?: string;
    disabled?: boolean;
}

export function Dropzone({
    title,
    description,
    onFilesSelected,
    multiple = true,
    accept,
    disabled = false,
}: DropzoneProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);

    function handleFiles(files: FileList | null) {
        if (!files?.length || disabled) return;

        onFilesSelected(Array.from(files));
    }

    return (
        <div
            className={`@container ${disabled
                    ? "cursor-not-allowed opacity-50"
                    : "cursor-pointer"
                }`}
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled}
            onClick={() => {
                if (!disabled) inputRef.current?.click();
            }}
            onKeyDown={(event) => {
                if (
                    !disabled &&
                    (event.key === "Enter" || event.key === " ")
                ) {
                    event.preventDefault();
                    inputRef.current?.click();
                }
            }}
            onDragOver={(event) => {
                event.preventDefault();

                if (!disabled) {
                    setIsDragging(true);
                }
            }}
            onDragLeave={(event) => {
                if (
                    !event.currentTarget.contains(
                        event.relatedTarget as Node | null
                    )
                ) {
                    setIsDragging(false);
                }
            }}
            onDrop={(event) => {
                event.preventDefault();
                setIsDragging(false);
                handleFiles(event.dataTransfer.files);
            }}
        >
            <ContentPanel
                title={title}
                description={description}
                compact
                className={`
        transition-colors
        @min-[480px]:px-6
        @min-[480px]:py-12
        @min-[480px]:[&>h2]:text-xl
        @min-[480px]:[&>div]:text-sm
        ${isDragging ? "border-[#FFB801] bg-[#FFB801]/5" : ""}
    `}
            />

            <input
                ref={inputRef}
                type="file"
                multiple={multiple}
                accept={accept}
                disabled={disabled}
                className="hidden"
                onClick={(event) => event.stopPropagation()}
                onChange={(event) => {
                    handleFiles(event.target.files);
                    event.target.value = "";
                }}
            />
        </div>
    );
}
