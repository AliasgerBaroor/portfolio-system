"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import {
    useWorkspaces,
} from "@/lib/queries/workspaces/workspace.queries";

import {
    useApplications,
} from "@/lib/queries/applications/application.queries";

import type {
    Workspace,
    Application,
} from "@/types/workspace.types";

type WorkspaceContextType = {
    workspaces: Workspace[];
    activeWorkspace: Workspace | null;
    activeWorkspaceId: string | null;
    setActiveWorkspaceId: (id: string) => void;
    refreshWorkspaces: () => Promise<void>;

    applications: Application[];
    refreshApplications: () => Promise<void>;
    applicationsLoading: boolean;
    applicationsError: string | null;

    loading: boolean;
    error: string | null;
};

const WorkspaceContext = createContext<
    WorkspaceContextType | undefined
>(undefined);

const STORAGE_KEY = "activeWorkspaceId";

export function WorkspaceProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [activeWorkspaceId, setActiveWorkspaceIdState] =
        useState<string | null>(null);

    const [selectionRestored, setSelectionRestored] =
        useState(false);

    // Workspace data is owned by TanStack Query.
    const {
        data: workspaces = [],
        isLoading: workspacesLoading,
        error: workspacesQueryError,
        refetch: refetchWorkspaces,
    } = useWorkspaces();

    // Restore the user's last selected workspace.
    useEffect(() => {
        const savedId = localStorage.getItem(STORAGE_KEY);

        setActiveWorkspaceIdState(savedId);
        setSelectionRestored(true);
    }, []);

    // Make sure the selected workspace still exists.
    useEffect(() => {
        if (!selectionRestored || workspacesLoading) return;

        if (workspaces.length === 0) {
            setActiveWorkspaceIdState(null);
            localStorage.removeItem(STORAGE_KEY);
            return;
        }

        const selectedWorkspaceExists = workspaces.some(
            (workspace) => workspace.id === activeWorkspaceId
        );

        if (!selectedWorkspaceExists) {
            const fallbackWorkspace = workspaces[0];

            if (fallbackWorkspace) {
                setActiveWorkspaceIdState(fallbackWorkspace.id);
                localStorage.setItem(STORAGE_KEY, fallbackWorkspace.id);
            }
        }
    }, [
        workspaces,
        activeWorkspaceId,
        workspacesLoading,
        selectionRestored,
    ]);

    // Persist active workspace selection.
    const setActiveWorkspaceId = useCallback((id: string) => {
        setActiveWorkspaceIdState(id);
        localStorage.setItem(STORAGE_KEY, id);
    }, []);

    const activeWorkspace = useMemo(
        () =>
            workspaces.find(
                (workspace) => workspace.id === activeWorkspaceId
            ) ?? null,
        [workspaces, activeWorkspaceId]
    );

    // Applications are fetched and cached independently per workspace.
    const {
        data: applications = [],
        isLoading: applicationsLoading,
        error: applicationsQueryError,
        refetch: refetchApplications,
    } = useApplications(activeWorkspaceId);

    const refreshWorkspaces = useCallback(async () => {
        await refetchWorkspaces();
    }, [refetchWorkspaces]);

    const refreshApplications = useCallback(async () => {
        if (!activeWorkspaceId) return;

        await refetchApplications();
    }, [activeWorkspaceId, refetchApplications]);

    const value = useMemo<WorkspaceContextType>(
        () => ({
            workspaces,
            activeWorkspace,
            activeWorkspaceId,
            setActiveWorkspaceId,
            refreshWorkspaces,

            applications,
            refreshApplications,
            applicationsLoading,
            applicationsError:
                applicationsQueryError instanceof Error
                    ? applicationsQueryError.message
                    : applicationsQueryError
                        ? "Unable to load applications."
                        : null,

            loading: workspacesLoading || !selectionRestored,
            error:
                workspacesQueryError instanceof Error
                    ? workspacesQueryError.message
                    : workspacesQueryError
                        ? "Unable to load your workspaces."
                        : null,
        }),
        [
            workspaces,
            activeWorkspace,
            activeWorkspaceId,
            setActiveWorkspaceId,
            refreshWorkspaces,
            applications,
            refreshApplications,
            applicationsLoading,
            applicationsQueryError,
            workspacesLoading,
            selectionRestored,
            workspacesQueryError,
        ]
    );

    return (
        <WorkspaceContext.Provider value={value}>
            {children}
        </WorkspaceContext.Provider>
    );
}

export function useWorkspace() {
    const context = useContext(WorkspaceContext);

    if (!context) {
        throw new Error(
            "useWorkspace must be used within a WorkspaceProvider."
        );
    }

    return context;
}