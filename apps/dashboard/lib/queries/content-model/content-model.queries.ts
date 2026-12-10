import { useQuery } from "@tanstack/react-query";

import { getContentModels } from "./content-model.api";
import { contentModelKeys } from "./content-model.keys";

export function useContentModels(applicationId: string | null) {
    return useQuery({
        queryKey: applicationId
            ? contentModelKeys.list(applicationId)
            : [...contentModelKeys.lists(), null],

        queryFn: () => {
            if (!applicationId) {
                throw new Error("Application ID is required.");
            }

            return getContentModels(applicationId);
        },

        enabled: !!applicationId,
    });
}