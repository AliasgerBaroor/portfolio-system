import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import {
    ApiCredentialParams,
    createApiCredential,
    getApiCredentials,
    revokeApiCredential,
} from "./api-credentials.api";

import { apiCredentialKeys } from "./api-credentials.keys";

import { CreateApiCredentialPayload } from "@/types/api-credentials.types";

export function useApiCredentials(params: ApiCredentialParams) {
    return useQuery({
        queryKey: apiCredentialKeys.list(
            params.workspaceId,
            params.applicationId,
            params.environmentId
        ),

        queryFn: () => getApiCredentials(params),

        enabled: Boolean(
            params.workspaceId &&
            params.applicationId &&
            params.environmentId
        ),
    });
}

export function useCreateApiCredential() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            params,
            payload,
        }: {
            params: ApiCredentialParams;
            payload: CreateApiCredentialPayload;
        }) => createApiCredential(params, payload),

        onSuccess: async (_, variables) => {
            await queryClient.invalidateQueries({
                queryKey: apiCredentialKeys.list(
                    variables.params.workspaceId,
                    variables.params.applicationId,
                    variables.params.environmentId
                ),
            });
        },
    });
}

export function useRevokeApiCredential() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: revokeApiCredential,

        onSuccess: async (_, variables) => {
            await queryClient.invalidateQueries({
                queryKey: apiCredentialKeys.list(
                    variables.workspaceId,
                    variables.applicationId,
                    variables.environmentId
                ),
            });
        },
    });
}