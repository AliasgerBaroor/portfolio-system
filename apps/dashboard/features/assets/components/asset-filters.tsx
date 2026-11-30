
"use client";

import { ResourceSelector } from "@/components/selectors";

interface AssetFilterOption {
    id: string;
    label: string;
}

interface AssetFiltersProps {
    type: string;
    status: string;
    typeOptions: AssetFilterOption[];
    statusOptions: AssetFilterOption[];
    onTypeChange: (value: string) => void;
    onStatusChange: (value: string) => void;
}

export function AssetFilters({
    type,
    status,
    typeOptions,
    statusOptions,
    onTypeChange,
    onStatusChange,
}: AssetFiltersProps) {
    const types = [
        { id: "all", label: "All Types" },
        ...typeOptions.filter((option) => option.id !== "all"),
    ];

    const statuses = [
        { id: "all", label: "All Statuses" },
        ...statusOptions.filter((option) => option.id !== "all"),
    ];

    return (
        <>
            <ResourceSelector
                label="Type"
                heading="Asset Types"
                options={types}
                value={type}
                onValueChange={onTypeChange}
                emptyMessage="No asset types available."
            />

            <ResourceSelector
                label="Status"
                heading="Asset Status"
                options={statuses}
                value={status}
                onValueChange={onStatusChange}
                emptyMessage="No asset statuses available."
            />
        </>
    );
}
