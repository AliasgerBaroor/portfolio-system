
"use client";

import { useParams } from "next/navigation";
import { useWorkspace } from "@/contexts/workspace-context";

function ApplicationById() {
  const { applicationId, workspaceId } = useParams<{
    applicationId: string;
    workspaceId: string;
  }>();

  const { applications, applicationsLoading } = useWorkspace();

  if (applicationsLoading) {
    return <div>Loading application...</div>;
  }

  const application = applications.find(
    (item) =>
      item.id === applicationId &&
      item.workspaceId === workspaceId
  );

  if (!application) {
    return <div>Application not found.</div>;
  }

  return (
    <div>
      <h1>{application.name}</h1>
      <p>{application.description}</p>
      <p>{application.type} · {application.integrationMode}</p>
    </div>
  );
}

export default ApplicationById;
