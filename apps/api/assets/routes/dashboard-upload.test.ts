
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";

import {
    ApplicationPermissionError,
} from "../../services/authorization/application-permission.service";
import { ASSET_PERMISSIONS } from "../../permissions";

import { createDashboardUploadAssetRoute } from "./dashboard-upload";

import {
    AssetUploadError,
    uploadAsset,
} from "../services/upload-asset.service";

const applicationId = "app_test";
const environmentId = "env_test";
const userId = "user_test";

const uploadedAsset = {
    id: "asset_test",
    environmentId,
    originalFilename: "image.png",
    mimeType: "image/png",
    sizeBytes: 4,
    checksum: "test_checksum",
    status: "READY" as const,
    createdAt: new Date("2026-01-02T00:00:00.000Z"),
};

function createTestApp(options?: {
    permissionError?: ApplicationPermissionError;
    uploadError?: AssetUploadError;
}) {
    const calls = {
        permission: 0,
        uploadAsset: 0,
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

    const uploadAssetFn = async (
        input: Parameters<typeof uploadAsset>[0],
    ) => {
        calls.uploadAsset += 1;
        calls.lastInput = input;

        if (options?.uploadError) {
            throw options.uploadError;
        }

        return uploadedAsset;
    };

    const app = new Hono();

    app.route(
        "/",
        createDashboardUploadAssetRoute(
            authMiddlewareFn,
            requireApplicationPermissionFn,
            uploadAssetFn,
        ),
    );

    return { app, calls };
}

function createUploadForm(options?: {
    includeFile?: boolean;
    category?: string;
}) {
    const formData = new FormData();

    if (options?.includeFile !== false) {
        const fileBody = new Uint8Array([1, 2, 3, 4]);

        formData.append(
            "file",
            new Blob([fileBody.buffer], { type: "image/png" }),
            "image.png",
        );
    }

    formData.append("category", options?.category ?? "IMAGE");

    return formData;
}

const uploadPath =
    `/dashboard/applications/${applicationId}/environments/${environmentId}/assets`;

describe("Dashboard upload asset HTTP route", () => {
    it("uploads an asset for a user with assets.create permission", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(uploadPath, {
            method: "POST",
            body: createUploadForm(),
        });

        const body = await response.json();

        assert.equal(response.status, 201);
        assert.deepEqual(body, {
            success: true,
            message: "Asset uploaded successfully.",
            asset: {
                ...uploadedAsset,
                createdAt: uploadedAsset.createdAt.toISOString(),
            },
        });

        assert.equal(calls.permission, 1);
        assert.equal(calls.uploadAsset, 1);

        assert.deepEqual(calls.lastPermission, {
            userId,
            applicationId,
            permission: ASSET_PERMISSIONS.CREATE,
        });

        const input = calls.lastInput as {
            applicationId: string;
            environmentId: string;
            userId: string;
            category: string;
            filename: string;
            mimeType: string;
            body: Uint8Array;
        };

        assert.equal(input.applicationId, applicationId);
        assert.equal(input.environmentId, environmentId);
        assert.equal(input.userId, userId);
        assert.equal(input.category, "IMAGE");
        assert.equal(input.filename, "image.png");
        assert.equal(input.mimeType, "image/png");
        assert.deepEqual(
            Array.from(input.body),
            [1, 2, 3, 4],
        );

        assert.equal("credentialId" in input, false);
    });

    it("rejects users without assets.create permission", async () => {
        const { app, calls } = createTestApp({
            permissionError: new ApplicationPermissionError(
                "Insufficient application permission.",
                403,
            ),
        });

        const response = await app.request(uploadPath, {
            method: "POST",
            body: createUploadForm(),
        });

        const body = await response.json();

        assert.equal(response.status, 403);
        assert.equal(body.success, false);
        assert.equal(calls.permission, 1);
        assert.equal(calls.uploadAsset, 0);
    });

    it("rejects requests without a file", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(uploadPath, {
            method: "POST",
            body: createUploadForm({ includeFile: false }),
        });

        const body = await response.json();

        assert.equal(response.status, 400);
        assert.equal(body.success, false);
        assert.equal(body.message, "A file is required.");
        assert.equal(calls.permission, 1);
        assert.equal(calls.uploadAsset, 0);
    });

    it("rejects unsupported asset categories", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(uploadPath, {
            method: "POST",
            body: createUploadForm({ category: "VIDEO" }),
        });

        const body = await response.json();

        assert.equal(response.status, 400);
        assert.equal(body.success, false);
        assert.equal(
            body.message,
            "Category must be IMAGE or FILE.",
        );
        assert.equal(calls.permission, 1);
        assert.equal(calls.uploadAsset, 0);
    });

    it("returns the upload service validation error", async () => {
        const { app, calls } = createTestApp({
            uploadError: new AssetUploadError(
                "File content does not match the declared file type.",
                400,
            ),
        });

        const response = await app.request(uploadPath, {
            method: "POST",
            body: createUploadForm(),
        });

        const body = await response.json();

        assert.equal(response.status, 400);
        assert.equal(body.success, false);
        assert.equal(
            body.message,
            "File content does not match the declared file type.",
        );
        assert.equal(calls.permission, 1);
        assert.equal(calls.uploadAsset, 1);
    });
});
