
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";

import {
    ApplicationPermissionError,
} from "../../services/authorization/application-permission.service";
import { ASSET_PERMISSIONS } from "../../permissions";
import {
    AssetNotFoundError,
} from "../services/get-asset.service";
import { createDashboardAssetDownloadRoute } from "./dashboard-download";

const applicationId = "app_test";
const environmentId = "env_test";
const assetId = "asset_test";
const userId = "user_test";

const downloadResult = {
    assetId,
    downloadUrl: "https://storage.example.com/signed-download",
    expiresInSeconds: 60,
    expiresAt: "2026-01-02T00:01:00.000Z",
};

function createTestApp(options?: {
    permissionError?: ApplicationPermissionError;
    assetError?: AssetNotFoundError;
}) {
    const calls = {
        permission: 0,
        getAssetDownload: 0,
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

    const getAssetDownloadFn = async (input: {
        applicationId: string;
        environmentId: string;
        assetId: string;
    }) => {
        calls.getAssetDownload += 1;
        calls.lastInput = input;

        if (options?.assetError) {
            throw options.assetError;
        }

        return downloadResult;
    };

    const app = new Hono();

    app.route(
        "/",
        createDashboardAssetDownloadRoute(
            authMiddlewareFn,
            requireApplicationPermissionFn,
            getAssetDownloadFn,
        ),
    );

    return { app, calls };
}

const downloadPath =
    `/dashboard/applications/${applicationId}/environments/${environmentId}/assets/${assetId}/download`;

describe("Dashboard asset download HTTP route", () => {
    it("returns a download URL for an authorized user", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(downloadPath);
        const body = await response.json();

        assert.equal(response.status, 200);
        assert.deepEqual(body, {
            success: true,
            download: downloadResult,
        });

        assert.equal(calls.permission, 1);
        assert.equal(calls.getAssetDownload, 1);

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

        const response = await app.request(downloadPath);
        const body = await response.json();

        assert.equal(response.status, 403);
        assert.equal(body.success, false);
        assert.equal(calls.permission, 1);
        assert.equal(calls.getAssetDownload, 0);
    });

    it("returns 404 when the asset does not exist", async () => {
        const { app, calls } = createTestApp({
            assetError: new AssetNotFoundError(),
        });

        const response = await app.request(downloadPath);
        const body = await response.json();

        assert.equal(response.status, 404);
        assert.equal(body.success, false);
        assert.equal(body.message, "Asset not found.");
        assert.equal(calls.permission, 1);
        assert.equal(calls.getAssetDownload, 1);
    });
});
