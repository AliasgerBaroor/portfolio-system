import api from "@/lib/api";
import type {
    WorkspaceListResponse,
    CreateWorkspaceResponse,
} from "@/types/workspace.types";

export async function getWorkspaces() {
    const response = await api.get<WorkspaceListResponse>(
        "/workspaces"
    );

    if (!response.data.success) {
        throw new Error(
            response.data.message || "Failed to load workspaces."
        );
    }

    return response.data.workspaces ?? [];
}

export async function createWorkspace(payload: {
    name: string;
    description?: string;
}) {
    const response = await api.post<CreateWorkspaceResponse>(
        "/workspaces",
        payload
    );

    if (!response.data.success || !response.data.workspace?.id) {
        throw new Error("Invalid workspace creation response.");
    }

    return response.data.workspace;
}