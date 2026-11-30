import { useQuery } from "@tanstack/react-query";

import { getApplicationEnvironments } from "./environments.api";
import { environmentKeys } from "./environments.keys";

export function useApplicationEnvironments(
    workspaceId: string,
    applicationId: string
) {
    return useQuery({
        queryKey: environmentKeys.list(workspaceId, applicationId),

        queryFn: () =>
            getApplicationEnvironments(workspaceId, applicationId),

        enabled: Boolean(workspaceId && applicationId),
    });
}