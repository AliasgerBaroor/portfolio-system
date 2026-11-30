import api from "@/lib/api";
import type { ApiEnvironment } from "@/types/api-credentials.types";

interface EnvironmentsResponse {
    success: boolean;
    environments: ApiEnvironment[];
}

export async function getApplicationEnvironments(
    workspaceId: string,
    applicationId: string
): Promise<ApiEnvironment[]> {
    const response = await api.get<EnvironmentsResponse>(
        `/workspaces/${workspaceId}/applications/${applicationId}/environments`
    );

    if (!response.data.success) {
        throw new Error("Failed to retrieve application environments.");
    }

    return response.data.environments;
}