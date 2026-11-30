"use client"
import PageHeader from "@/components/layouts/page-header"
import { useWorkspace } from "@/contexts/workspace-context";
import { Button } from "@workspace/ui/components/button"
import { useParams } from "next/navigation";

function EnvironmentPage() {
    const { applicationId, workspaceId } = useParams<{
        applicationId: string;
        workspaceId: string;
    }>();

    const { activeWorkspace, applications, applicationsLoading } =
        useWorkspace();

    const application = applications.find(
        (item) =>
            item.id === applicationId &&
            item.workspaceId === workspaceId
    );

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
                        label: "Environments",
                    },
                ]}
                title="Environments"
                description="Seprate content, assets and keys per stage."
                actions={
                   <>
                        <Button
                            size="sm"
                        // onClick={handleCreateKey}
                        // disabled={!selectedEnvironment}
                        >
                            Create Environment
                        </Button>
                   </>
                }
            />
</div>
    )
}

export default EnvironmentPage