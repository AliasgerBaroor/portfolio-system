
import { Hono } from "hono";

import { authMiddleware } from "../../../middleware/auth.middleware";
import {
    ApplicationPermissionError,
    requireApplicationPermission,
} from "../../../services/authorization/application-permission.service";

import { listContentModels } from "../../services/content-model/content-model.service";
import { CONTENT_PERMISSIONS } from "../../../permissions";

const list = new Hono();

list.get("/", authMiddleware, async (c) => {
    const applicationId = c.req.param("applicationId");

    if (!applicationId) {
        return c.json(
            {
                success: false,
                message: "Application ID is required.",
            },
            400,
        );
    }

    try {
        const user = c.get("user");

        await requireApplicationPermission(
            user.id,
            applicationId,
            CONTENT_PERMISSIONS.MODEL_READ,
        );

        const contentModels = await listContentModels(applicationId);

        return c.json({
            success: true,
            contentModels,
        });
    } catch (error) {
        if (error instanceof ApplicationPermissionError) {
            return c.json(
                {
                    success: false,
                    message: error.message,
                },
                error.statusCode,
            );
        }

        console.error("List content models error:", error);

        return c.json(
            {
                success: false,
                message: "Failed to retrieve content models.",
            },
            500,
        );
    }
});

export default list;
