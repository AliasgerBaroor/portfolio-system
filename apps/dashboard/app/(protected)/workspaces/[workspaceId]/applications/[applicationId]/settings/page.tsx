"use client";
import { useArchiveApplication } from "@/lib/queries/applications/application.mutations";
import { Button } from "@workspace/ui/components/button";
import { useParams } from "next/navigation";

function ApplicationSettings() {
    const { applicationId, workspaceId } = useParams<{
      applicationId: string;
      workspaceId: string;
    }>();

  const archiveMutation = useArchiveApplication(workspaceId);

  return (
    <div className="flex justify-center px-4">
      <section className="w-full max-w-2xl rounded-[20px] border-[3px] border-[#E84B35] bg-white p-5 shadow-[0_6px_0_#E84B35]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#E84B35]">
              Danger Zone
            </p>

            <h2 className="text-lg font-bold text-[#221E15]">
              Archive application
            </h2>

            <p className="mt-1 text-sm leading-5 text-[#77736C]">
              Stops serving content. API keys stop working.
            </p>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => archiveMutation.mutate(applicationId)}
            disabled={archiveMutation.isPending}
            className="shrink-0 rounded-full border-2 border-[#E84B35] bg-white px-4 text-sm font-semibold text-[#E84B35] shadow-[0_3px_0_#E84B35] hover:bg-[#FFF1ED] hover:text-[#E84B35]"
          >
            {archiveMutation.isPending ? "Archiving..." : "Archive"}
          </Button>
        </div>
      </section>
    </div>
  );
}

export default ApplicationSettings;