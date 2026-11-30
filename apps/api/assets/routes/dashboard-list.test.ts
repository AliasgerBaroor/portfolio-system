
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";

import { ApplicationPermissionError } from "../../services/authorization/application-permission.service";
import { ASSET_PERMISSIONS } from "../../permissions";
import { createDashboardListAssetsRoute } from "./dashboard-list";
import { AssetStatus } from "@prisma/client";

const applicationId = "app_test";
const environmentId = "env_test";
const userId = "user_test";

const listingResult = {
    assets: [
        {
            id: "asset_1",
            environmentId,
            originalFilename: "image.png",
            mimeType: "image/png",
            sizeBytes: 1024,
            checksum: null,
            status: AssetStatus.READY,
            createdAt: new Date("2026-01-02T00:00:00.000Z"),
        },
    ],
    pagination: {
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
    },
};

function createTestApp(options?: {
    permissionError?: ApplicationPermissionError;
}) {
    const calls = {
        permission: 0,
        listAssets: 0,
        lastPermission: undefined as
            | {
                userId: string;
                applicationId: string;
                permission: string;
            }
            | undefined,
        lastInput: undefined as unknown,
    };

    const authMiddlewareFn: MiddlewareHandler = async (c, next) => {
        c.set("user", { id: userId } as never);
        await next();
    };

    const requireApplicationPermissionFn = async (
        checkedUserId: string,
        checkedApplicationId: string,
        permission: string,
    ) => {
        calls.permission += 1;
        calls.lastPermission = {
            userId: checkedUserId,
            applicationId: checkedApplicationId,
            permission,
        };

        if (options?.permissionError) {
            throw options.permissionError;
        }
        return {
            id: applicationId,
            name: "Test application",
            workspaceId: "workspace_test",
            workspace: {
                ownerId: userId,
                members: [],
            },
        };
    };

    const listAssetsFn = async (
        _applicationId: string,
        _environmentId: string,
        input: unknown,
    ) => {
        calls.listAssets += 1;
        calls.lastInput = input;
        return listingResult;
    };

    const app = new Hono();

    app.route(
        "/",
        createDashboardListAssetsRoute(
            authMiddlewareFn,
            requireApplicationPermissionFn,
            listAssetsFn,
        ),
    );

    return { app, calls };
}

const endpoint =
    `/dashboard/applications/${applicationId}/environments/${environmentId}/assets`;

describe("Dashboard list assets HTTP route", () => {
    it("returns assets and pagination for an authorized user", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(endpoint);

        assert.equal(response.status, 200);

        assert.deepEqual(await response.json(), {
            success: true,
            message: "Assets retrieved successfully.",
            ...JSON.parse(JSON.stringify(listingResult)),
        });

        assert.equal(calls.permission, 1);
        assert.equal(calls.listAssets, 1);

        assert.deepEqual(calls.lastPermission, {
            userId,
            applicationId,
            permission: ASSET_PERMISSIONS.READ,
        });

        assert.deepEqual(calls.lastInput, {
            page: 1,
            limit: 20,
        });
    });

    it("rejects users without assets.read permission", async () => {
        const { app, calls } = createTestApp({
            permissionError: new ApplicationPermissionError(
                "Insufficient application permission.",
                403,
            ),
        });

        const response = await app.request(endpoint);

        assert.equal(response.status, 403);

        assert.deepEqual(await response.json(), {
            success: false,
            message: "Insufficient application permission.",
        });

        assert.equal(calls.permission, 1);
        assert.equal(calls.listAssets, 0);
    });

    it("rejects invalid pagination parameters", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(
            `${endpoint}?page=0&limit=200`,
        );

        assert.equal(response.status, 400);

        const body = await response.json();

        assert.equal(body.success, false);
        assert.equal(
            body.message,
            "Invalid asset query parameters.",
        );

        assert.equal(calls.permission, 1);
        assert.equal(calls.listAssets, 0);
    });

    it("passes valid pagination parameters to the service", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(
            `${endpoint}?page=2&limit=10`,
        );

        assert.equal(response.status, 200);

        assert.deepEqual(calls.lastInput, {
            page: 2,
            limit: 10,
        });

        assert.equal(calls.listAssets, 1);
    });
});
