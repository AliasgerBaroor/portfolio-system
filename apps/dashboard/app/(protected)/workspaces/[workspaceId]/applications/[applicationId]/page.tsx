"use client"
import CreateApplicationDialog from "@/components/dialog/create-application-dialog";
import PageHeader from "@/components/layouts/page-header"
import { useAuth } from "@/contexts/auth-context";
import { useWorkspace } from "@/contexts/workspace-context";
import { formatStatus } from "@/features/assets/utils/format-status";
import { getStatusStyles } from "@/features/assets/utils/get-status-styles";
import { useApplications } from "@/lib/queries/applications/application.queries";
import { useApplicationEnvironments } from "@/lib/queries/environments/environments.queries";
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils";
import { useParams } from "next/navigation";
import { useState } from "react";

function AplicationOverview() {
  const { applicationId, workspaceId } = useParams<{
    applicationId: string;
    workspaceId: string;
  }>();

  const { activeWorkspace, refreshWorkspaces } =
    useWorkspace();

  const {
    refetch: refreshApplications, data: applications = [], isLoading: applicationsLoading
  } = useApplications(workspaceId || null);

  const { user } = useAuth();

  const role = user?.role;

      const {
          data: environments = [],
          isLoading,
          isError,
          refetch,
      } = useApplicationEnvironments(workspaceId, applicationId);

  const [dialogOpen, setDialogOpen] = useState(false);

  if (!workspaceId || workspaceId === "undefined") {
    return (
      <div className="p-6 text-sm text-red-600">
        Invalid workspace URL.
      </div>
    );
  }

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
          { label: application.name },
        ]}
        title={application.name}
        description="Portfolio with About, Projects and Contact."
        actions={
          <>
            <span
              className={cn(
                "shrink-0 rounded-full border-2 px-2 py-1",
                "text-xs font-semibold capitalize",
                getStatusStyles(application.status.replaceAll("_", " "))
              )}
            >
              {formatStatus(application.status.replaceAll("_", " "))}
            </span>
            <Button
              className={"bg-white"}
              size="sm"
            //   onClick={() => setUploadDialogOpen(true)}
            //   disabled={!environmentId}
            >
              Invite Member
            </Button>
            <Button
              size="sm"
              onClick={() => setDialogOpen(true)}
              disabled={!workspaceId}
            >
              Create application
            </Button>
          </>
        }
      />
      <div
        className="grid w-full grid-cols-1 justify-between gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="h-48 w-full max-w-[280px] rounded-lg border-2 border-[#221E15] bg-white p-6 shadow-[6px_6px_0_#221E15] flex flex-col gap-2">
          <h5 className="text-xl leading-7 text-muted-foreground font-semibold">Applications</h5>
          <h2 className="text-5xl font-bold">{applications.length}</h2>
        </div>

        <div className="h-48 w-full max-w-[280px] rounded-lg border-2 border-[#221E15] bg-white p-6 shadow-[6px_6px_0_#221E15] flex flex-col gap-2">
          <h5 className="text-xl leading-7 text-muted-foreground font-semibold">Members</h5>
          <h2 className="text-5xl font-bold">5</h2>
        </div>

        <div className="h-48 w-full max-w-[280px] rounded-lg border-2 border-[#221E15] bg-white p-6 shadow-[6px_6px_0_#221E15] flex flex-col gap-2">
          <h5 className="text-xl leading-7 text-muted-foreground font-semibold">Pending Invitations</h5>
          <h2 className="text-5xl font-bold">2</h2>
        </div>

        <div className="h-48 w-full max-w-[280px] rounded-lg border-2 border-[#221E15] bg-white p-6 shadow-[6px_6px_0_#221E15] flex flex-col gap-2">
          <h5 className="text-xl leading-7 text-muted-foreground font-semibold">Your Role</h5>
          <h2 className="text-5xl font-bold">{role}</h2>
        </div>
      </div>
      <div className="grid w-full grid-cols-12 gap-6">
        {/* 8/12 width */}
        <div className="col-span-7 border-2 border-[#221E15] bg-white p-6 shadow-[6px_6px_0_#221E15] rounded-md">
          <div className="border-b-2 border-[#DED7C8] pb-2 flex justify-between items-center">
            <h5 className="text-[20px] font-semibold uppercase">
              Environments
            </h5>

          </div>

          <div className="flex flex-col gap-4 pt-2">
            {environments.map((env) => (
              <div className="flex justify-between items-center border-b-2 border-[#DED7C8] pb-3" key={env.id}>
                <div className="flex flex-col gap-1">
                  <h5 className="text-[20px] font-semibold">
                    {env.name}
                  </h5>
                  <p className="text-[16px] font-medium text-muted-foreground">
                    {env.description ?? `${env.name} environment`}
                  </p>
                </div>

                <span
                  className={cn(
                    "shrink-0 rounded-full border-2 px-2 py-1",
                    "text-xs font-semibold capitalize",
                    getStatusStyles(env.status.replaceAll("_", " "))
                  )}
                >
                  {formatStatus(env.status.replaceAll("_", " "))}
                </span>
              </div>
            ))}
          </div>

        </div>

        {/* 4/12 width */}
        <div className="col-span-5 border-2 border-[#221E15] bg-white p-6 shadow-[6px_6px_0_#221E15] rounded-md">
        </div>
      </div>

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
  )
}

export default AplicationOverview