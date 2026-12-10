import {
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import { archiveApplication } from "./application.api";
import { applicationKeys } from "./application.keys";

export function useArchiveApplication(workspaceId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (applicationId: string) =>
            archiveApplication(workspaceId, applicationId),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: applicationKeys.list(workspaceId),
            });
        },
    });
}