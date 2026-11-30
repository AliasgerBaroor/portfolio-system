
"use client";

import { useParams, usePathname } from "next/navigation";

import WorkspaceSidebar from "@/components/workspace/workspace-sidebar";
import ApplicationSidebar from "../../../../components/applications/application-sidebar";

export default function WorkspaceLayoutShell({
    children,
}: {
    children: React.ReactNode;
}) {
    const params = useParams<{ workspaceId: string }>();
    const pathname = usePathname();

    const workspaceId = params.workspaceId;

    // Only switch sidebar for a specific application route.
    // The applications listing page keeps the workspace sidebar.
    const isApplicationRoute = pathname.startsWith(
        `/workspaces/${workspaceId}/applications/`
    );

    return (
        <div className="flex h-full min-h-0 w-full overflow-hidden">
            {isApplicationRoute ? (
                <ApplicationSidebar />
            ) : (
                <WorkspaceSidebar />
            )}

            <main className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-[#F3EEE2] p-8">
                {children}
            </main>
        </div>
    );
}
