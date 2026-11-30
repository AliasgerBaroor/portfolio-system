
import { Hono } from "hono";

import type { MiddlewareHandler } from "hono";

import { authMiddleware } from "../../middleware/auth.middleware";

import {
    ApplicationPermissionError,
    requireApplicationPermission,
} from "../../services/authorization/application-permission.service";

import { ASSET_PERMISSIONS } from "../../permissions";

import {
    AssetListingError,
    listAssets,
} from "../services/list-assets.service";

import { ListAssetsSchema } from "../validators/list-assets.validator";

export function createDashboardListAssetsRoute(
    authMiddlewareFn: MiddlewareHandler = authMiddleware,
    requireApplicationPermissionFn = requireApplicationPermission,
    listAssetsFn = listAssets,
) {
    const dashboardList = new Hono();

    dashboardList.get(
        "/dashboard/applications/:applicationId/environments/:environmentId/assets",
        authMiddlewareFn,
        async (c) => {
            const { applicationId, environmentId } = c.req.param();

            if (!applicationId || !environmentId) {
                return c.json({
                    success: false,
                    message: "Application ID and environment ID are required.",
                }, 400);
            }

            try {
                const user = c.get("user");

                await requireApplicationPermissionFn(
                    user.id,
                    applicationId,
                    ASSET_PERMISSIONS.READ,
                );

                const parsed = ListAssetsSchema.safeParse(c.req.query());

                if (!parsed.success) {
                    return c.json({
                        success: false,
                        message: "Invalid asset query parameters.",
                        errors: parsed.error.flatten(),
                    }, 400);
                }

                const result = await listAssetsFn(
                    applicationId,
                    environmentId,
                    parsed.data,
                );

                return c.json({
                    success: true,
                    message: "Assets retrieved successfully.",
                    ...result,
                });
            } catch (error) {
                if (
                    error instanceof ApplicationPermissionError ||
                    error instanceof AssetListingError
                ) {
                    return c.json({
                        success: false,
                        message: error.message,
                    }, error.statusCode);
                }

                console.error("Dashboard list assets route error:", error);

                return c.json({
                    success: false,
                    message: "Failed to retrieve assets.",
                }, 500);
            }
        },
    );

    return dashboardList;
}

export default createDashboardListAssetsRoute();
