"use client"
import ContentModelsPanel from "@/components/content-models/content-models-panel";
import PageHeader from "@/components/layouts/page-header"
import { useWorkspace } from "@/contexts/workspace-context";
import { EnvironmentSelect } from "@/features/assets/components/environment-select";
import { ContentModelFilters } from "@/features/content-models/content-model-filters";
import { useContentModels } from "@/lib/queries/content-model/content-model.queries";
import { ContentModelStatusFilter, contentModelStatusOptions } from "@/types/content-model.types";
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

function ContentModels() {
        const router = useRouter();
    
    const { applicationId, workspaceId } = useParams<{
        applicationId: string;
        workspaceId: string;
    }>();

    const { activeWorkspace, applications, applicationsLoading } =
        useWorkspace();

    const [environmentId, setEnvironmentId] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    const [contentModelsStatus, setContentModelsStatus] =
        useState<ContentModelStatusFilter>("ALL");

    const application = applications.find(
        (item) =>
            item.id === applicationId &&
            item.workspaceId === workspaceId
    );

    const {
        data: contentModels = [],
        isLoading,
        error,
        refetch: refreshContentModels,
    } = useContentModels(applicationId);

    const filteredContentModels = contentModels.filter((model) => {
        const matchesStatus =
            contentModelsStatus === "ALL" ||
            model.status === contentModelsStatus;

        const searchTerm = search.trim().toLowerCase();

        const matchesSearch =
            !searchTerm ||
            model.name.toLowerCase().includes(searchTerm) ||
            model.slug.toLowerCase().includes(searchTerm);

        return matchesStatus && matchesSearch;
    });

    if (applicationsLoading) {
        return <div>Loading application...</div>;
    }

    if (!application) {
        return <div>Application not found.</div>;
    }

    return (
        <div className="min-w-0 flex flex-col gap-6">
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
                    { label: "Content Models" },
                ]}
                title="Content Models"
                description="Define the shape of your content: About, Projects, Experience."
                actions={
                    <>
                        <EnvironmentSelect
                            value={environmentId}
                            onValueChange={setEnvironmentId}
                        />
                        <Button
                            size="sm"
                            //   onClick={() => setUploadDialogOpen(true)}
                        >
                            Create model
                        </Button>
                    </>
                }
            />

            <div className="flex items-center gap-4">
                <Input
                    placeholder="Search content models..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />

                <ContentModelFilters
                    status={contentModelsStatus}
                    statusOptions={contentModelStatusOptions}
                    onStatusChange={setContentModelsStatus}
                />

            </div>

            <div className="mt-6">
                <ContentModelsPanel
                    contentModels={contentModels}
                    loading={isLoading}
                    error={!!error}
                    onRetry={() => refreshContentModels()}
                    onSelect={(model) => {
                        
                    }
                }
                />
            </div>
        </div>
    )
}

export default ContentModels