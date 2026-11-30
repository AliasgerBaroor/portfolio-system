import api from "@/lib/api";

import {
    ApiCredential,
    CreateApiCredentialPayload,
} from "@/types/api-credentials.types";

export interface ApiCredentialParams {
    workspaceId: string;
    applicationId: string;
    environmentId: string;
}

export interface CreateApiCredentialResponse {
    success: boolean;
    message: string;
    credential: ApiCredential;
    secret: string;
}

export interface ApiCredentialListResponse {
    success: boolean;
    credentials: ApiCredential[];
}

export interface RevokeApiCredentialResponse {
    success: boolean;
    message: string;
    credential: ApiCredential;
}

export function getCredentialPath(params: ApiCredentialParams) {
    return `/workspaces/${params.workspaceId}/applications/${params.applicationId}/environments/${params.environmentId}/credentials`;
}

export async function getApiCredentials(
    params: ApiCredentialParams
): Promise<ApiCredential[]> {
    const response = await api.get<ApiCredentialListResponse>(
        getCredentialPath(params)
    );

    if (!response.data.success) {
        throw new Error("Failed to retrieve API credentials.");
    }

    return response.data.credentials;
}

export async function createApiCredential(
    params: ApiCredentialParams,
    payload: CreateApiCredentialPayload
): Promise<CreateApiCredentialResponse> {
    const response = await api.post<CreateApiCredentialResponse>(
        getCredentialPath(params),
        payload
    );

    if (!response.data.success) {
        throw new Error(
            response.data.message || "Failed to create API credential."
        );
    }

    return response.data;
}

export async function revokeApiCredential(
    params: ApiCredentialParams & { credentialId: string }
): Promise<RevokeApiCredentialResponse> {
    const { credentialId, ...credentialParams } = params;

    const response = await api.delete<RevokeApiCredentialResponse>(
        `${getCredentialPath(credentialParams)}/${credentialId}`
    );

    if (!response.data.success) {
        throw new Error(
            response.data.message || "Failed to revoke API credential."
        );
    }

    return response.data;
}