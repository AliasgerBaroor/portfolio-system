
import { Hono } from "hono";

import type { MiddlewareHandler } from "hono";

import { authMiddleware } from "../../middleware/auth.middleware";

import {
    ApplicationPermissionError,
    requireApplicationPermission,
} from "../../services/authorization/application-permission.service";

import { ASSET_PERMISSIONS } from "../../permissions";

import { AssetNotFoundError } from "../services/get-asset.service";
import { getAssetDownload } from "../services/get-asset-download.service";

export function createDashboardAssetDownloadRoute(
    authMiddlewareFn: MiddlewareHandler = authMiddleware,
    requireApplicationPermissionFn = requireApplicationPermission,
    getAssetDownloadFn = getAssetDownload,
) {
    const dashboardDownload = new Hono();

    dashboardDownload.get(
        "/dashboard/applications/:applicationId/environments/:environmentId/assets/:assetId/download",
        authMiddlewareFn,
        async (c) => {
            const applicationId = c.req.param("applicationId");
            const environmentId = c.req.param("environmentId");
            const assetId = c.req.param("assetId");

            if (!applicationId || !environmentId || !assetId) {
                return c.json({
                    success: false,
                    message: "Application, environment, and asset IDs are required.",
                }, 400);
            }

            try {
                const user = c.get("user");

                await requireApplicationPermissionFn(
                    user.id,
                    applicationId,
                    ASSET_PERMISSIONS.READ,
                );

                const result = await getAssetDownloadFn({
                    applicationId,
                    environmentId,
                    assetId,
                });

                return c.json({
                    success: true,
                    download: result,
                });
            } catch (error) {
                if (error instanceof ApplicationPermissionError) {
                    return c.json({
                        success: false,
                        message: error.message,
                    }, error.statusCode);
                }

                if (error instanceof AssetNotFoundError) {
                    return c.json({
                        success: false,
                        message: error.message,
                    }, 404);
                }

                console.error("Dashboard asset download route error:", error);

                return c.json({
                    success: false,
                    message: "Failed to generate asset download URL.",
                }, 500);
            }
        },
    );

    return dashboardDownload;
}

export default createDashboardAssetDownloadRoute();
