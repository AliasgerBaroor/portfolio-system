
"use client";

import { DataTable } from "@workspace/ui/components/data-table";
import { Button } from "@workspace/ui/components/button";

import {
    ApiCredential,
    ApiEnvironment,
} from "@/types/api-credentials.types";

import { getApiCredentialColumns } from "./api-credentials.columns";
import { getApiCredentialStatus } from "./get-api-status";

interface ApiCredentialsPanelProps {
    environments: ApiEnvironment[];
    environmentId: string;
    onEnvironmentChange: (environmentId: string) => void;
    credentials: ApiCredential[];
    onRevoke: (credential: ApiCredential) => void;
    loading: boolean;
    error: boolean;
    onRetry: () => void;
}

export default function ApiCredentialsPanel({
    environments,
    environmentId,
    onEnvironmentChange,
    credentials,
    onRevoke,
    loading,
    error,
    onRetry,
}: ApiCredentialsPanelProps) {
    const columns = getApiCredentialColumns();

    const activeEnvironments = environments.filter(
        (environment) => environment.status === "ACTIVE"
    );

    const visibleCredentials = credentials.filter(
        (credential) => credential.environmentId === environmentId
    );

    return (
        <section className="relative w-full">
            {/* Environment tabs - remain mounted */}
            <div className="relative z-10 flex w-fit items-center gap-4 rounded-t-xl border-3 border-b-0 border-[#221E15] bg-white p-4">
                {activeEnvironments.map((environment) => {
                    const active = environmentId === environment.id;

                    return (
                        <Button
                            key={environment.id}
                            size="sm"
                            variant={active ? "default" : "ghost"}
                            aria-pressed={active}
                            onClick={() =>
                                onEnvironmentChange(environment.id)
                            }
                            className={`font-['Delight'] text-[16px] font-medium leading-6 tracking-[0.24px] transition-all ${active
                                    ? "border border-[#221E15] bg-[#FFB801] text-[#221E15]"
                                    : "border border-transparent bg-transparent text-[#434134] hover:border-[#221E15] hover:bg-[#F3EEE2]"
                                }`}
                        >
                            {environment.name}
                        </Button>
                    );
                })}
            </div>

            {/* Credentials area */}
            <div className="-mt-[3px] min-h-[220px] rounded-b-[20px] rounded-r-[20px] border-3 border-[#221E15] bg-white py-4 shadow-[0_7px_0_#221E15]">

                {loading ? (
                    <div className="flex min-h-[180px] items-center justify-center">
                        <div className="flex items-center gap-3 text-sm text-[#77736C]">
                            <span className="size-4 animate-spin rounded-full border-2 border-[#DED7C8] border-t-[#221E15]" />
                            Loading credentials...
                        </div>
                    </div>
                ) : error ? (
                    <div className="flex min-h-[180px] flex-col items-center justify-center gap-3">
                        <p className="text-sm text-[#77736C]">
                            Unable to load API credentials.
                        </p>

                        <Button
                            size="sm"
                            variant="outline"
                            onClick={onRetry}
                        >
                            Retry
                        </Button>
                    </div>
                ) : (
                    <DataTable
                        columns={columns}
                        data={visibleCredentials}
                        getRowId={(credential) => credential.id}
                        emptyTitle="No API keys yet"
                        emptyDescription="Create an API key to connect your application."
                        bordered={false}
                        shadow={false}
                        rowActions={(credential) => (
                            <button
                                type="button"
                                disabled={
                                    getApiCredentialStatus(credential) !== "ACTIVE"
                                }
                                onClick={() => onRevoke(credential)}
                                className="rounded-full border-2 border-[#F84F2E] px-4 py-1.5 text-sm font-semibold text-[#F84F2E] transition-colors hover:bg-[#FFF0EC] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Revoke
                            </button>
                        )}
                    />
                )}
            </div>
        </section>
    );
}
