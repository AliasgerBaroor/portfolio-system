import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { AssetStatus, type PrismaClient } from "@prisma/client";

import { createGetAssetRoute } from "./get";
import { AssetNotFoundError } from "../services/get-asset.service";

const applicationId = "app_test";
const environmentId = "env_test";
const assetId = "asset_test";
const secret = "lgfx_test_credential";

const asset = {
    id: assetId,
    environmentId,
    originalFilename: "image.png",
    mimeType: "image/png",
    sizeBytes: 1024,
    checksum: null,
    status: AssetStatus.READY,
    createdAt: new Date("2026-01-02T00:00:00.000Z"),
};

function createTestApp(
    scopes: string[] = ["assets.read"],
    assetResult: typeof asset | null = asset,
) {
    const calls = {
        getAsset: 0,
        lastInput: undefined as unknown,
    };

    const db = {
        applicationCredential: {
            findUnique: async () => ({
                id: "credential_test",
                environmentId,
                scopes,
                expiresAt: null,
                revokedAt: null,
                environment: {
                    id: environmentId,
                    applicationId,
                    status: "ACTIVE",
                    deletedAt: null,
                    application: {
                        id: applicationId,
                        status: "ACTIVE",
                        deletedAt: null,
                    },
                },
            }),
            updateMany: async () => ({ count: 1 }),
        },
    } as unknown as PrismaClient;

    const getAssetFn = async (input: unknown) => {
        calls.getAsset += 1;
        calls.lastInput = input;

        if (!assetResult) {
            throw new AssetNotFoundError();
        }

        return assetResult;
    };

    const app = new Hono();

    app.route(
        "/",
        createGetAssetRoute(db, getAssetFn),
    );

    return { app, calls };
}

const endpoint =
    `/applications/${applicationId}/environments/${environmentId}/assets/${assetId}`;

describe("Get asset HTTP route", () => {
    it("returns asset metadata for an authenticated request", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(endpoint, {
            headers: {
                Authorization: `Bearer ${secret}`,
            },
        });

        assert.equal(response.status, 200);

        assert.deepEqual(await response.json(), {
            success: true,
            asset: JSON.parse(JSON.stringify(asset)),
        });

        assert.equal(calls.getAsset, 1);
        assert.deepEqual(calls.lastInput, {
            applicationId,
            environmentId,
            assetId,
        });
    });

    it("rejects requests without authorization", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(endpoint);

        assert.equal(response.status, 401);
        assert.deepEqual(await response.json(), {
            success: false,
            message: "Authorization header is required.",
        });

        assert.equal(calls.getAsset, 0);
    });

    it("rejects credentials without assets.read scope", async () => {
        const { app, calls } = createTestApp(["content.entries.read"]);

        const response = await app.request(endpoint, {
            headers: {
                Authorization: `Bearer ${secret}`,
            },
        });

        assert.equal(response.status, 403);
        assert.deepEqual(await response.json(), {
            success: false,
            message: "Insufficient application credential scope.",
        });

        assert.equal(calls.getAsset, 0);
    });

    it("rejects access to a different environment", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(
            `/applications/${applicationId}/environments/another_env/assets/${assetId}`,
            {
                headers: {
                    Authorization: `Bearer ${secret}`,
                },
            },
        );

        assert.equal(response.status, 403);
        assert.deepEqual(await response.json(), {
            success: false,
            message: "Credential cannot access this application environment.",
        });

        assert.equal(calls.getAsset, 0);
    });

    it("returns 404 when the asset does not exist", async () => {
        const { app, calls } = createTestApp(
            ["assets.read"],
            null,
        );

        const response = await app.request(endpoint, {
            headers: {
                Authorization: `Bearer ${secret}`,
            },
        });

        assert.equal(response.status, 404);
        assert.deepEqual(await response.json(), {
            success: false,
            message: "Asset not found.",
        });

        assert.equal(calls.getAsset, 1);
    });
});
