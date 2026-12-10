"use client";

import { ResourceSelector } from "@/components/selectors";
import { ContentModelStatusFilter } from "@/types/content-model.types";

interface ContentModelFiltersProps {
    status: ContentModelStatusFilter;
    statusOptions: {
        id: ContentModelStatusFilter;
        label: string;
    }[];
    onStatusChange: (status: ContentModelStatusFilter) => void;
}

export function ContentModelFilters({
    status,
    statusOptions,
    onStatusChange,
}: ContentModelFiltersProps) {
    const statuses = [
        { id: "ALL" as const, label: "All Statuses" },
        ...statusOptions.filter((option) => option.id !== "ALL"),
    ];

    return (
        <ResourceSelector
            label="Status"
            heading="Content Model Status"
            options={statuses}
            value={status}
            onValueChange={(value) => {
                if (
                    value === "ALL" ||
                    value === "DRAFT" ||
                    value === "ACTIVE" ||
                    value === "ARCHIVED"
                ) {
                    onStatusChange(value);
                }
            }}
            emptyMessage="No Content Model statuses available."
        />
    );
}