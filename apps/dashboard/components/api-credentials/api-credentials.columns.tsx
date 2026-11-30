
import type { DataTableColumn } from "@workspace/ui/components/data-table";

import type {
    ApiCredential,
    ApplicationCredentialScope,
} from "@/types/api-credentials.types";
import { getApiCredentialStatus } from "./get-api-status";

function formatRelativeDate(value: string | null): string {
    if (!value) return "Never";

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

function formatExpiry(value: string | null): string {
    if (!value) return "Never";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Unknown";

    return new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(date);
}

function StatusBadge({ status }: { status: ReturnType<typeof getApiCredentialStatus> }) {
    const styles = {
        ACTIVE: "border-green-700 bg-green-50 text-green-700",
        REVOKED: "border-red-600 bg-red-50 text-red-600",
        EXPIRED: "border-amber-600 bg-amber-50 text-amber-700",
    };

    return (
        <span
            className={`inline-flex whitespace-nowrap rounded-full border-2 px-3 py-1 text-sm font-semibold ${styles[status]}`}
        >
            {status.charAt(0) + status.slice(1).toLowerCase()}
        </span>
    );
}

export function getApiCredentialColumns(): DataTableColumn<ApiCredential>[] {
    return [
        {
            id: "name",
            header: "Name",
            width: "170px",
            cell: (row) => (
                <div className="min-w-[110px]">
                    <p className="font-bold text-[#221E15]">{row.name}</p>
                    {row.description && (
                        <p className="mt-1 text-sm text-[#77736C]">
                            {row.description}
                        </p>
                    )}
                </div>
            ),
        },
        {
            id: "key",
            header: "Key",
            width: "150px",
            cell: (row) => (
                <code className="whitespace-nowrap font-mono text-sm">
                    {row.keyPrefix}...
                </code>
            ),
        },
        {
            id: "scopes",
            header: "Scopes",
            maxItems: 3,
            getItems: (credential) =>
                credential.scopes.map((scope: ApplicationCredentialScope) => (
                    <span
                        key={scope}
                        className="rounded-full border border-[#DED7C8] bg-[#FAF8F3] px-3 py-1 text-xs"
                    >
                        {scope}
                    </span>
                )),
        },
        {
            id: "lastUsed",
            header: "Last used",
            width: "110px",
            cell: (row) => (
                <span className="text-[#77736C]">
                    {formatRelativeDate(row.lastUsedAt)}
                </span>
            ),
        },
        {
            id: "expires",
            header: "Expires",
            width: "120px",
            cell: (row) => (
                <span className="text-[#77736C]">
                    {formatExpiry(row.expiresAt)}
                </span>
            ),
        },
        {
            id: "status",
            header: "Status",
            width: "110px",
            cell: (row) => (
                <StatusBadge status={getApiCredentialStatus(row)} />
            ),
        },
    ];
}
