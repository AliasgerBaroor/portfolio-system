"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

import { Button } from "@workspace/ui/components/button";

import type {
    ApiCredential,
    ApiEnvironment,
    CreateApiCredentialPayload,
} from "@/types/api-credentials.types";

import { useWorkspace } from "@/contexts/workspace-context";
import PageHeader from "@/components/layouts/page-header";
import { useDashboardToast } from "@/components/theme/toast/dashboard-toast-provider";
import Notice from "@/components/ui/notice";
import ApiCredentialsPanel from "@/components/api-credentials/api-credentials-panel";
import CreateApiKeyDialog from "@/components/dialog/create-api-key-dialog";

import {
    useApiCredentials,
    useCreateApiCredential,
    useRevokeApiCredential,
} from "@/lib/queries/api-credentials/api-credentials.queries";
import { useApplicationEnvironments } from "@/lib/queries/environments/environments.queries";
import { EmptyState } from "@/components/states/empty-state";

export default function ApiCredentialsPage() {
    const { applicationId, workspaceId } = useParams<{
        applicationId: string;
        workspaceId: string;
    }>();

    const { activeWorkspace, applications, applicationsLoading } =
        useWorkspace();

    const { warning, info } = useDashboardToast();

    const createMutation = useCreateApiCredential();

    const [createdSecret, setCreatedSecret] = useState<{
        name: string;
        secret: string;
    } | null>(null);

    const [environmentId, setEnvironmentId] = useState("");
    const [createDialogOpen, setCreateDialogOpen] = useState(false);

    const {
        data: environments = [],
        isLoading: environmentsLoading,
        isError: environmentsIsError,
        refetch: refreshEnvironments,
    } = useApplicationEnvironments(workspaceId, applicationId);

    const activeEnvironments = useMemo(
        () => environments.filter(
            (environment) => environment.status === "ACTIVE"
        ),
        [environments]
    );

    const application = applications.find(
        (item) =>
            item.id === applicationId &&
            item.workspaceId === workspaceId
    );

    // Select the first available environment instead of assuming an ID.
    useEffect(() => {
        if (
            !activeEnvironments.some(
                (environment) => environment.id === environmentId
            )
        ) {
            setEnvironmentId(activeEnvironments[0]?.id ?? "");
        }
    }, [activeEnvironments, environmentId]);

    const credentialParams = {
        workspaceId,
        applicationId,
        environmentId,
    };

    const {
        data: credentials = [],
        isLoading: credentialsLoading,
        isFetching: credentialsFetching,
        isError: credentialsIsError,
        refetch: refreshCredentials,
    } = useApiCredentials(credentialParams);

    const revokeMutation = useRevokeApiCredential();

    const selectedEnvironment = environments.find(
        (environment) => environment.id === environmentId
    );

    async function handleRevoke(credential: ApiCredential) {
        const confirmed = window.confirm(
            `Are you sure you want to revoke "${credential.name}"?`
        );

        if (!confirmed) return;

        try {
            await revokeMutation.mutateAsync({
                ...credentialParams,
                credentialId: credential.id,
            });

            info(`API credential "${credential.name}" revoked successfully.`);
        } catch (error) {
            warning(
                error instanceof Error
                    ? error.message
                    : "Failed to revoke API credential."
            );
        }
    }

    function handleCreateKey() {
        setCreateDialogOpen(true);
    }

    async function handleCreateApiKey(
        payload: CreateApiCredentialPayload
    ) {
        const result = await createMutation.mutateAsync({
            params: {
                workspaceId,
                applicationId,
                environmentId,
            },
            payload,
        });

        // Keep the secret only in temporary component state.
        setCreatedSecret({
            name: result.credential.name,
            secret: result.secret,
        });

        info("API key created successfully.", {
            title: "API key created",
        });
    }

    if (applicationsLoading) {
        return <div>Loading application...</div>;
    }

    if (!application) {
        return <div>Application not found.</div>;
    }


    return (
        <div className="min-w-0 p-6">
            <PageHeader
                breadcrumbs={[
                    {
                        label: activeWorkspace?.name ?? "Workspace",
                        href: `/workspaces/${workspaceId}`,
                    },
                    {
                        label: "Applications",
                        href: `/workspaces/${workspaceId}/applications`,
                    },
                    {
                        label: application.name,
                        href: `/workspaces/${workspaceId}/applications/${applicationId}`,
                    },
                    {
                        label: "API credentials",
                    },
                ]}
                title="API credentials"
                description="Keys let your app read and write content in one environment."
                actions={
                    <Button
                        size="sm"
                        onClick={handleCreateKey}
                        disabled={!selectedEnvironment}
                    >
                        Create API key
                    </Button>
                }
            />

            <Notice>
                The full secret is shown only once, when you create a key.
                Store it somewhere safe.
            </Notice>

            {environmentsLoading ? (
                <div className="mt-6 rounded-xl border-2 border-[#221E15] bg-white p-8 text-center">
                    Loading environments...
                </div>
            ) : environmentsIsError ? (
                <div className="mt-6 flex items-center justify-between rounded-xl border border-[#DED7C8] bg-white p-6">
                    <p>Unable to load application environments.</p>

                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => refreshEnvironments()}
                    >
                        Retry
                    </Button>
                </div>
            ) : activeEnvironments.length === 0 ? (
                <EmptyState title="No active environments available" description="Create an environment before generating an API key."/>
            ) : (
                <div className="mt-6">
                    <ApiCredentialsPanel
                        environments={activeEnvironments}
                        environmentId={environmentId}
                        onEnvironmentChange={setEnvironmentId}
                        credentials={credentials}
                        onRevoke={handleRevoke}
                        loading={credentialsLoading}
                        error={credentialsIsError}
                        onRetry={() => refreshCredentials()}
                    />
                </div>
            )}

            {createDialogOpen && selectedEnvironment && (
                <CreateApiKeyDialog
                    environment={selectedEnvironment}
                    onClose={() => setCreateDialogOpen(false)}
                    onCreate={handleCreateApiKey}
                />
            )}
            {createdSecret && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="created-secret-title"
                        className="w-full max-w-lg rounded-xl border-2 border-[#221E15] bg-white p-6 shadow-[6px_6px_0_#221E15]"
                    >
                        <h2
                            id="created-secret-title"
                            className="text-xl font-semibold text-[#221E15]"
                        >
                            API key created
                        </h2>

                        <p className="mt-2 text-sm text-[#77736C]">
                            Your key "{createdSecret.name}" has been created.
                            Copy the secret now. You won't be able to view it again.
                        </p>

                        <div className="mt-5 rounded-lg border border-[#DED7C8] bg-[#F3EEE2] p-3">
                            <code className="block break-all font-mono text-sm text-[#221E15]">
                                {createdSecret.secret}
                            </code>
                        </div>

                        <div className="mt-5 flex justify-end gap-3">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    navigator.clipboard.writeText(createdSecret.secret);
                                    info("API key copied to clipboard.");
                                }}
                            >
                                Copy secret
                            </Button>

                            <Button onClick={() => setCreatedSecret(null)}>
                                Done
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}