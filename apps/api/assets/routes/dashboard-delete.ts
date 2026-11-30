
import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";

import { authMiddleware } from "../../middleware/auth.middleware";

import {
    ApplicationPermissionError,
    requireApplicationPermission,
} from "../../services/authorization/application-permission.service";

import { ASSET_PERMISSIONS } from "../../permissions";

import { AssetNotFoundError } from "../services/get-asset.service";

import {
    AssetDeletionError,
    deleteAsset,
} from "../services/delete-asset.service";

export function createDashboardDeleteAssetRoute(
    authMiddlewareFn: MiddlewareHandler = authMiddleware,
    requireApplicationPermissionFn = requireApplicationPermission,
    deleteAssetFn = deleteAsset,
) {
    const dashboardDelete = new Hono();

    dashboardDelete.delete(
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
                    ASSET_PERMISSIONS.DELETE,
                );

                const asset = await deleteAssetFn({
                    applicationId,
                    environmentId,
                    assetId,
                });

                return c.json({
                    success: true,
                    message: "Asset deleted successfully.",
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

                if (error instanceof AssetDeletionError) {
                    return c.json({
                        success: false,
                        message: error.message,
                    }, 500);
                }

                console.error("Dashboard asset deletion route error:", error);

                return c.json({
                    success: false,
                    message: "Failed to delete asset.",
                }, 500);
            }
        },
    );

    return dashboardDelete;
}

export default createDashboardDeleteAssetRoute();
