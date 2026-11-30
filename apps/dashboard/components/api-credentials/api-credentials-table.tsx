
"use client";

import { useMemo } from "react";

import {
    DataTable,
} from "@workspace/ui/components/data-table";

import type { ApiCredential } from "@/types/api-credentials.types";
import { getApiCredentialColumns } from "./api-credentials.columns";
import { getApiCredentialStatus } from "./get-api-status";

interface ApiCredentialsTableProps {
    credentials: ApiCredential[];
    loading?: boolean;
    error?: string | null;
    onRetry?: () => void;
    onRevoke: (credential: ApiCredential) => void;
}

export default function ApiCredentialsTable({
    credentials,
    loading = false,
    error,
    onRetry,
    onRevoke,
}: ApiCredentialsTableProps) {
    const columns = useMemo(
        () => getApiCredentialColumns(),
        []
    );

    return (
        <DataTable
            columns={columns}
            data={credentials}
            getRowId={(credential) => credential.id}
            loading={loading}
            error={error}
            onRetry={onRetry}
            emptyTitle="No API keys yet"
            emptyDescription="Create an API key to connect your application."
            rowActions={(credential) => (
                <button
                    type="button"
                    disabled={getApiCredentialStatus(credential) !== "ACTIVE"}
                    onClick={() => onRevoke(credential)}
                    className="rounded-full border-2 border-[#F84F2E] px-4 py-1.5 text-sm font-semibold text-[#F84F2E] transition-colors hover:bg-[#FFF0EC] disabled:cursor-not-allowed disabled:opacity-40"
                >
                    Revoke
                </button>
            )}
        />
    );
}
