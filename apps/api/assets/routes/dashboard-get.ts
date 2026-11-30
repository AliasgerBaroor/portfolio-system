
import { Hono } from "hono";

import type { MiddlewareHandler } from "hono";

import { authMiddleware } from "../../middleware/auth.middleware";

import {
    ApplicationPermissionError,
    requireApplicationPermission,
} from "../../services/authorization/application-permission.service";

import { ASSET_PERMISSIONS } from "../../permissions";

import {
    AssetNotFoundError,
    getAsset,
} from "../services/get-asset.service";

export function createDashboardGetAssetRoute(
    authMiddlewareFn: MiddlewareHandler = authMiddleware,
    requireApplicationPermissionFn = requireApplicationPermission,
    getAssetFn = getAsset,
) {
    const dashboardGet = new Hono();

    dashboardGet.get(
        "/dashboard/applications/:applicationId/environments/:environmentId/assets/:assetId",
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

                const asset = await getAssetFn({
                    applicationId,
                    environmentId,
                    assetId,
                });

                return c.json({
                    success: true,
                    asset,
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

                console.error("Dashboard asset retrieval route error:", error);

                return c.json({
                    success: false,
                    message: "Failed to retrieve asset.",
                }, 500);
            }
        },
    );

    return dashboardGet;
}

export default createDashboardGetAssetRoute();
