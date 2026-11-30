import api from "@/lib/api";
import type {
    ApplicationListResponse,
} from "@/types/workspace.types";

export async function getApplications(
    workspaceId: string,
    signal?: AbortSignal
) {
    const response = await api.get<ApplicationListResponse>(
        `/workspaces/${workspaceId}/applications`,
        { signal }
    );

    if (!response.data.success) {
        throw new Error(
            response.data.message || "Failed to load applications."
        );
    }

    return response.data.applications ?? [];
}