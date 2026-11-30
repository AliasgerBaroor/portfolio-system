
import { Hono } from "hono";
import type { PrismaClient } from "@prisma/client";
import { prisma } from "../../lib/prisma";

import {
    createApplicationCredentialMiddleware,
} from "../../middleware/application-credential.middleware";
import { requireApplicationEnvironment } from "../../middleware/require-application-environment.middleware";
import { requireApplicationCredentialScope } from "../../middleware/require-application-credential-scope.middleware";

import {
    AssetListingError,
    listAssets,
} from "../services/list-assets.service";

import { ListAssetsSchema } from "../validators/list-assets.validator";

export function createListAssetsRoute(
    db: PrismaClient = prisma,
    listAssetsFn = listAssets,
) {
    const list = new Hono();

    list.get(
        "/applications/:applicationId/environments/:environmentId/assets",
        createApplicationCredentialMiddleware(db),
        requireApplicationEnvironment(),
        requireApplicationCredentialScope("assets.read"),
        async (c) => {
            const { applicationId, environmentId } = c.req.param();

            if (!applicationId || !environmentId) {
                return c.json({
                    success: false,
                    message: "Application ID and environment ID are required.",
                }, 400);
            }

            const parsed = ListAssetsSchema.safeParse(c.req.query());

            if (!parsed.success) {
                return c.json({
                    success: false,
                    message: "Invalid asset query parameters.",
                    errors: parsed.error.flatten(),
                }, 400);
            }

            try {
                const result = await listAssetsFn(
                    applicationId,
                    environmentId,
                    parsed.data,
                    db,
                );

                return c.json({
                    success: true,
                    message: "Assets retrieved successfully.",
                    ...result,
                });
            } catch (error) {
                if (error instanceof AssetListingError) {
                    return c.json({
                        success: false,
                        message: error.message,
                    }, error.statusCode);
                }

                console.error("List assets route error:", error);

                return c.json({
                    success: false,
                    message: "Failed to retrieve assets.",
                }, 500);
            }
        },
    );

    return list;
}

export default createListAssetsRoute();