export type Workspace = {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    status: string;
    ownerId: string;
    createdAt: string;
    updatedAt: string;
    membership: {
        role: {
            id: string;
            name: string;
            key: string;
            permissions: unknown;
        };
    } | null;
    _count: {
        members: number;
        applications: number;
    };
};

export type Application = {
    id: string;
    workspaceId: string;
    name: string;
    slug: string;
    description: string | null;
    type: string;
    integrationMode: string;
    status: string;
    createdById: string;
    createdAt: string;
    updatedAt: string;
};

export interface WorkspaceListResponse {
    success: boolean;
    workspaces: Workspace[];
    message?: string;
}

export interface ApplicationListResponse {
    success: boolean;
    applications: Application[];
    message?: string;
}

export interface CreateWorkspaceResponse {
    success: boolean;
    workspace: {
        id: string;
        name: string;
        slug: string;
        description?: string | null;
    };
}