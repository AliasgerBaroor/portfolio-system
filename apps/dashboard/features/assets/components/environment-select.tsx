"use client";

import { useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";

import { useApplicationEnvironments } from "@/lib/queries/environments/environments.queries";
import { ResourceSelector } from "@/components/selectors";

interface EnvironmentSelectProps {
    value: string | null;
    onValueChange: (environmentId: string | null) => void;
}

export function EnvironmentSelect({
    value,
    onValueChange,
}: EnvironmentSelectProps) {
    const router = useRouter();

    const { applicationId, workspaceId } = useParams<{
        applicationId: string;
        workspaceId: string;
    }>();

    const {
        data: environments = [],
        isLoading,
        isError,
        refetch,
    } = useApplicationEnvironments(workspaceId, applicationId);

    const activeEnvironments = useMemo(
        () => environments.filter(
            (environment) => environment.status === "ACTIVE"
        ),
        [environments]
    );

    useEffect(() => {
        if (
            !activeEnvironments.some(
                (environment) => environment.id === value
            )
        ) {
            onValueChange(activeEnvironments[0]?.id ?? null);
        }
    }, [activeEnvironments, value, onValueChange]);

    return (
        <ResourceSelector
            label="Environment"
            heading="Environments"
            options={activeEnvironments.map((environment) => ({
                id: environment.id,
                label: environment.name,
                description: environment.status,
            }))}
            value={value}
            onValueChange={onValueChange}
            loading={isLoading}
            error={isError ? "Unable to load environments." : null}
            onRetry={() => refetch()}
            emptyMessage="No active environments found."
            action={{
                label: "Manage Environments",
                onSelect: () => {
                    router.push(
                        `/workspaces/${workspaceId}/applications/${applicationId}/environments`
                    );
                },
            }}
        />
    );
}