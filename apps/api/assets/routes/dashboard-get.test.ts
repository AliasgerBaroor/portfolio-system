
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";
import { AssetStatus } from "@prisma/client";

import {
    ApplicationPermissionError,
} from "../../services/authorization/application-permission.service";
import { ASSET_PERMISSIONS } from "../../permissions";
import {
    AssetNotFoundError,
} from "../services/get-asset.service";
import { createDashboardGetAssetRoute } from "./dashboard-get";

const applicationId = "app_test";
const environmentId = "env_test";
const assetId = "asset_test";
const userId = "user_test";

const assetResult = {
    id: assetId,
    environmentId,
    originalFilename: "image.png",
    mimeType: "image/png",
    sizeBytes: 1024,
    checksum: null,
    status: AssetStatus.READY,
    createdAt: new Date("2026-01-02T00:00:00.000Z"),
};

function createTestApp(options?: {
    permissionError?: ApplicationPermissionError;
    assetError?: AssetNotFoundError;
}) {
    const calls = {
        permission: 0,
        getAsset: 0,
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

    const getAssetFn = async (input: {
        applicationId: string;
        environmentId: string;
        assetId: string;
    }) => {
        calls.getAsset += 1;
        calls.lastInput = input;

        if (options?.assetError) {
            throw options.assetError;
        }

        return assetResult;
    };

    const app = new Hono();

    app.route(
        "/",
        createDashboardGetAssetRoute(
            authMiddlewareFn,
            requireApplicationPermissionFn,
            getAssetFn,
        ),
    );

    return { app, calls };
}

const assetPath =
    `/dashboard/applications/${applicationId}/environments/${environmentId}/assets/${assetId}`;

describe("Dashboard get asset HTTP route", () => {
    it("returns the asset for an authorized user", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(assetPath);
        const body = await response.json();

        assert.equal(response.status, 200);
        assert.deepEqual(body, {
            success: true,
            asset: {
                ...assetResult,
                createdAt: assetResult.createdAt.toISOString(),
            },
        });

        assert.equal(calls.permission, 1);
        assert.equal(calls.getAsset, 1);

        assert.deepEqual(calls.lastPermission, {
            userId,
            applicationId,
            permission: ASSET_PERMISSIONS.READ,
        });

        assert.deepEqual(calls.lastInput, {
            applicationId,
            environmentId,
            assetId,
        });
    });

    it("rejects users without assets.read permission", async () => {
        const { app, calls } = createTestApp({
            permissionError: new ApplicationPermissionError(
                "Insufficient application permission.",
                403,
            ),
        });

        const response = await app.request(assetPath);
        const body = await response.json();

        assert.equal(response.status, 403);
        assert.equal(body.success, false);
        assert.equal(calls.permission, 1);
        assert.equal(calls.getAsset, 0);
    });

    it("returns 404 when the asset does not exist", async () => {
        const { app, calls } = createTestApp({
            assetError: new AssetNotFoundError(),
        });

        const response = await app.request(assetPath);
        const body = await response.json();

        assert.equal(response.status, 404);
        assert.equal(body.success, false);
        assert.equal(body.message, "Asset not found.");
        assert.equal(calls.permission, 1);
        assert.equal(calls.getAsset, 1);
    });
});
