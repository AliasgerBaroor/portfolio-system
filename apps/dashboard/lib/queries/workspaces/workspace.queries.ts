import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import {
    createWorkspace,
    getWorkspaces,
} from "./workspace.api";

import { workspaceKeys } from "./workspace.keys";

export function useWorkspaces() {
    return useQuery({
        queryKey: workspaceKeys.lists(),
        queryFn: getWorkspaces,
    });
}

export function useCreateWorkspace() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createWorkspace,

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: workspaceKeys.lists(),
            });
        },
    });
}