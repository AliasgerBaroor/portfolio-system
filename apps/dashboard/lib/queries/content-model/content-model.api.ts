import api from "@/lib/api";
import type {
    ContentModel,
    ContentModelListResponse,
} from "@/types/content-model.types";

export async function getContentModels(
    applicationId: string
): Promise<ContentModel[]> {
    const response = await api.get<ContentModelListResponse>(
        `/applications/${applicationId}/content-models`
    );

    if (!response.data.success) {
        throw new Error(
            response.data.message || "Failed to load content models."
        );
    }

    return response.data.contentModels ?? [];
}