import { ApiCredential, ApiCredentialStatus } from "@/types/api-credentials.types";

export function getApiCredentialStatus(
    credential: ApiCredential
): ApiCredentialStatus {
    if (credential.revokedAt) return "REVOKED";

    if (
        credential.expiresAt &&
        new Date(credential.expiresAt).getTime() <= Date.now()
    ) {
        return "EXPIRED";
    }

    return "ACTIVE";
}