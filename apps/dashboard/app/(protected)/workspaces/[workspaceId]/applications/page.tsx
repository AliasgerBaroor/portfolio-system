
"use client";

import "./applications.css";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { useWorkspace } from "@/contexts/workspace-context";
import { useApplications } from "@/lib/queries/applications/application.queries";

import CreateApplicationDialog from "@/components/dialog/create-application-dialog";

import { Button } from "@workspace/ui/components/button";
import ApplicationCard from "@/components/applications/application-card";
import PageHeader from "@/components/layouts/page-header";
import { EmptyState } from "@/components/states/empty-state";

export default function ApplicationsPage() {
    const params = useParams<{ workspaceId: string }>();
    const router = useRouter();

    const { activeWorkspace, refreshWorkspaces } = useWorkspace();

    const [dialogOpen, setDialogOpen] = useState(false);

    const workspaceId = params.workspaceId;

    const {
        data: applications = [],
        isLoading: applicationsLoading,
        error: applicationsError,
        refetch: refreshApplications,
    } = useApplications(workspaceId || null);

    if (!workspaceId || workspaceId === "undefined") {
        return (
            <div className="p-6 text-sm text-red-600">
                Invalid workspace URL.
            </div>
        );
    }

    if (applicationsLoading) {
        return (
            <div className="p-6 text-sm text-[#77736C]">
                Loading applications...
            </div>
        );
    }

    if (applicationsError) {
        return (
            <div className="p-6">
                <p className="text-sm text-red-600">
                    {applicationsError instanceof Error
                        ? applicationsError.message
                        : "Unable to load applications."}
                </p>

                <Button size="sm" onClick={() => refreshApplications()}>
                    Retry
                </Button>
            </div>
        );
    }

    return (
        <div className="p-6">
            <PageHeader
                breadcrumbs={[
                    {
                        label: activeWorkspace?.name ?? "Workspace",
                        href: `/workspaces/${workspaceId}`,
                    },
                    {
                        label: "Applications",
                    },
                ]}
                title="Applications"
                description="Products and sites that live in this workspace."
                actions={
                    <Button
                        size="sm"
                        onClick={() => setDialogOpen(true)}
                    >
                        Create application
                    </Button>
                }
            />

            {applications.length === 0 ? (
                <EmptyState title="No applications yet" description="Create your first application to get started."/>
            ) : (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    {applications.map((application) => (
                        <ApplicationCard
                            key={application.id}
                            application={application}
                            onOpen={(app) => {
                                router.push(
                                    `/workspaces/${workspaceId}/applications/${app.id}`
                                );
                            }}
                            onSettings={(app) => {
                                router.push(
                                    `/workspaces/${workspaceId}/applications/${app.id}/settings`
                                );
                            }}
                        />
                    ))}

                    <button
                        type="button"
                        onClick={() => setDialogOpen(true)}
                        className="flex min-h-[330px] flex-col items-center justify-center rounded-[20px] border-[3px] border-dashed border-[#221E15] bg-transparent px-6 py-10 text-center transition-colors hover:bg-[#F3EEE2]"
                    >
                        <span className="text-xl font-bold text-[#221E15]">
                            + New application
                        </span>

                        <span className="mt-2 text-sm text-[#77736C]">
                            Website, portfolio, web app...
                        </span>
                    </button>
                </div>
            )}

            {dialogOpen && (
                <CreateApplicationDialog
                    workspaceId={workspaceId}
                    onClose={() => setDialogOpen(false)}
                    onCreated={async () => {
                        await Promise.all([
                            refreshApplications(),
                            refreshWorkspaces(),
                        ]);
                    }}
                />
            )}
        </div>
    );
}
