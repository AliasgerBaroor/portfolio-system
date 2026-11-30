"use client";
import WorkspaceSidebar from "@/components/workspace/workspace-sidebar";
import { useWorkspace } from "@/contexts/workspace-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

  export default function DashboardPage() {
    const router = useRouter();

    const {
      activeWorkspaceId,
      loading,
      error,
      workspaces,
    } = useWorkspace();

    useEffect(() => {
      if (loading || error) return;

      if (activeWorkspaceId) {
        router.replace(`/workspaces/${activeWorkspaceId}`);
      } else if (workspaces.length === 0) {
        router.replace("/workspaces/create");
      }
    }, [activeWorkspaceId, loading, error, workspaces, router]);
  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden">
      {/* Sidebar */}
   <WorkspaceSidebar />

      {/* Main content */}
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-[#F3EEE2] p-8">
        <h1 className="text-2xl font-semibold text-[#221E15]">
          Dashboard
        </h1>

        <p className="mt-2 text-sm text-[#221E15]/65">
          Your workspace is ready. Content management will be available
          through the Content Engine.
        </p>
      </main>
    </div>
  );
}
