import { useQuery } from "@tanstack/react-query";

import { getApplicationEnvironments } from "./environments.api";
import { environmentKeys } from "./environments.keys";
import { ApiEnvironment } from "@/types/api-credentials.types";

export function useApplicationEnvironments(
    workspaceId: string,
    applicationId: string
) {
    return useQuery<ApiEnvironment[]>({
        queryKey: environmentKeys.list(workspaceId, applicationId),

        queryFn: () =>
            getApplicationEnvironments(workspaceId, applicationId),

        enabled: Boolean(workspaceId && applicationId),
    });
}