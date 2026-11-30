import { useQuery } from "@tanstack/react-query";

import { getApplications } from "./application.api";
import { applicationKeys } from "./application.keys";

export function useApplications(workspaceId: string | null) {
    return useQuery({
        queryKey: applicationKeys.list(workspaceId ?? ""),
        queryFn: ({ signal }) =>
            getApplications(workspaceId!, signal),
        enabled: Boolean(workspaceId),
    });
}