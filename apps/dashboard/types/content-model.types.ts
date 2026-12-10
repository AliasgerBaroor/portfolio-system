export type ContentModelStatus =
    | "DRAFT"
    | "ACTIVE"
    | "ARCHIVED";

export type ContentModelStatusFilter =
    | ContentModelStatus
    | "ALL";

export const contentModelStatusOptions = [
    { id: "DRAFT", label: "Draft" },
    { id: "ACTIVE", label: "Active" },
    { id: "ARCHIVED", label: "Archived" },
] satisfies {
    id: ContentModelStatus;
    label: string;
}[];

export interface ContentModel {
    id: string;
    applicationId: string;
    name: string;
    slug: string;
    description: string | null;
    status: ContentModelStatus;
    schemaVersion: number;
    isSystem: boolean;
    createdAt: string;
    updatedAt: string;
    _count: {
        fields: number;
        entries: number;
    };
}

export interface ContentModelListResponse {
    success: boolean;
    message?: string;
    contentModels: ContentModel[];
}