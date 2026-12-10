export const supportedFileTypes = [
    "png",
    "jpeg",
    "webp",
    "gif",
    "pdf",
    "text",
    "docx",
    "xlsx",
    "csv",
    "string"
] as const;

export type SupportedFileType = (typeof supportedFileTypes)[number];