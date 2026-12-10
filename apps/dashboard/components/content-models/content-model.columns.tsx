import type { DataTableColumn } from "@workspace/ui/components/data-table";

import type {
    ContentModel,
    ContentModelStatus,
} from "@/types/content-model.types";

function formatRelativeDate(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Unknown";

    const diff = date.getTime() - Date.now();
    const hours = Math.round(diff / 3600000);
    const days = Math.round(hours / 24);

    const formatter = new Intl.RelativeTimeFormat("en", {
        numeric: "auto",
    });

    if (Math.abs(hours) < 24) {
        return formatter.format(hours, "hour");
    }

    if (Math.abs(days) < 30) {
        return formatter.format(days, "day");
    }

    const months = Math.round(days / 30);

    if (Math.abs(months) < 12) {
        return formatter.format(months, "month");
    }

    return formatter.format(Math.round(days / 365), "year");
}

function StatusBadge({ status }: { status: ContentModelStatus }) {
    const styles: Record<ContentModelStatus, string> = {
        DRAFT: "border-amber-600 bg-amber-50 text-amber-700",
        ACTIVE: "border-green-700 bg-green-50 text-green-700",
        ARCHIVED: "border-[#96897F] bg-[#F3F0EC] text-[#77736C]",
    };

    const labels: Record<ContentModelStatus, string> = {
        DRAFT: "Draft",
        ACTIVE: "Active",
        ARCHIVED: "Archived",
    };

    return (
        <span
            className={`inline-flex whitespace-nowrap rounded-full border-2 px-3 py-1 text-sm font-semibold ${styles[status]}`}
        >
            {labels[status]}
        </span>
    );
}

export function getContentModelsColumns(): DataTableColumn<ContentModel>[] {
    return [
        {
            id: "name",
            header: "Model",
            width: "190px",
            cell: (row) => (
                <div className="min-w-[130px]">
                    <div className="flex items-center gap-2">
                        <p className="font-bold text-[#221E15]">
                            {row.name}
                        </p>

                        {row.isSystem && (
                            <span className="rounded-full border border-[#DED7C8] bg-[#FAF8F3] px-2 py-0.5 text-[10px] font-semibold text-[#77736C]">
                                System
                            </span>
                        )}
                    </div>

                    {row.description && (
                        <p className="mt-1 line-clamp-2 text-sm text-[#77736C]">
                            {row.description}
                        </p>
                    )}
                </div>
            ),
        },
        {
            id: "slug",
            header: "Slug",
            width: "150px",
            cell: (row) => (
                <code className="whitespace-nowrap rounded bg-[#FAF8F3] px-2 py-1 font-mono text-sm text-[#77736C]">
                    {row.slug}
                </code>
            ),
        },
        {
            id: "fields",
            header: "Fields",
            width: "90px",
            cell: (row) => (
                <span className="font-medium text-[#221E15]">
                    {row._count.fields}
                </span>
            ),
        },
        {
            id: "entries",
            header: "Entries",
            width: "90px",
            cell: (row) => (
                <span className="font-medium text-[#221E15]">
                    {row._count.entries}
                </span>
            ),
        },
        {
            id: "schemaVersion",
            header: "Schema",
            width: "100px",
            cell: (row) => (
                <span className="text-[#77736C]">
                    v{row.schemaVersion}
                </span>
            ),
        },
        {
            id: "status",
            header: "Status",
            width: "110px",
            cell: (row) => (
                <StatusBadge status={row.status} />
            ),
        },
        {
            id: "updatedAt",
            header: "Last updated",
            width: "130px",
            cell: (row) => (
                <span className="whitespace-nowrap text-sm text-[#77736C]">
                    {formatRelativeDate(row.updatedAt)}
                </span>
            ),
        },
    ];
}