
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { MiddlewareHandler } from "hono";

import { authMiddleware } from "../../middleware/auth.middleware";

import {
    ApplicationPermissionError,
    requireApplicationPermission,
} from "../../services/authorization/application-permission.service";

import { ASSET_PERMISSIONS } from "../../permissions";

import {
    AssetUploadError,
    uploadAsset,
} from "../services/upload-asset.service";

export function createDashboardUploadAssetRoute(
    authMiddlewareFn: MiddlewareHandler = authMiddleware,
    requireApplicationPermissionFn = requireApplicationPermission,
    uploadAssetFn = uploadAsset,
) {
    const dashboardUpload = new Hono();

    dashboardUpload.post(
        "/dashboard/applications/:applicationId/environments/:environmentId/assets",
        bodyLimit({
            maxSize: 26 * 1024 * 1024,
            onError: (c) =>
                c.json({
                    success: false,
                    message: "Request exceeds the maximum allowed upload size.",
                }, 413),
        }),
        authMiddlewareFn,
        async (c) => {
            const { applicationId, environmentId } = c.req.param();

            try {
                const user = c.get("user");

                await requireApplicationPermissionFn(
                    user.id,
                    applicationId,
                    ASSET_PERMISSIONS.CREATE,
                );

                const formData = await c.req.formData();
                const file = formData.get("file");
                const category = formData.get("category");

                if (!(file instanceof File)) {
                    return c.json({
                        success: false,
                        message: "A file is required.",
                    }, 400);
                }

                if (category !== "IMAGE" && category !== "FILE") {
                    return c.json({
                        success: false,
                        message: "Category must be IMAGE or FILE.",
                    }, 400);
                }

                const asset = await uploadAssetFn({
                    applicationId,
                    environmentId,
                    userId: user.id,
                    category,
                    filename: file.name,
                    mimeType: file.type,
                    body: new Uint8Array(await file.arrayBuffer()),
                });

                return c.json({
                    success: true,
                    message: "Asset uploaded successfully.",
                    asset,
                }, 201);
            } catch (error) {
                if (
                    error instanceof ApplicationPermissionError ||
                    error instanceof AssetUploadError
                ) {
                    return c.json({
                        success: false,
                        message: error.message,
                    }, error.statusCode);
                }

                console.error("Dashboard asset upload route error:", error);

                return c.json({
                    success: false,
                    message: "Failed to upload asset.",
                }, 500);
            }
        },
    );

    return dashboardUpload;
}

export default createDashboardUploadAssetRoute();
