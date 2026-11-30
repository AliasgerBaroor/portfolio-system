
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { PrismaClient } from "@prisma/client";

import { createAssetDownloadRoute } from "./download";
import { AssetNotFoundError } from "../services/get-asset.service";

const applicationId = "app_test";
const environmentId = "env_test";
const assetId = "asset_test";
const secret = "lgfx_test_credential";

const downloadResult = {
    assetId,
    downloadUrl: "https://storage.example.com/signed/image.png",
    expiresInSeconds: 60,
    expiresAt: "2026-01-02T00:01:00.000Z",
};

function createTestApp(
    scopes: string[] = ["assets.read"],
    shouldFail = false,
) {
    const calls = {
        getAssetDownload: 0,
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

    const getAssetDownloadFn = async (input: unknown) => {
        calls.getAssetDownload += 1;
        calls.lastInput = input;

        if (shouldFail) {
            throw new Error("Storage credentials or internal details");
        }

        return downloadResult;
    };

    const app = new Hono();

    app.route(
        "/",
        createAssetDownloadRoute(db, getAssetDownloadFn),
    );

    return { app, calls };
}

const endpoint =
    `/applications/${applicationId}/environments/${environmentId}/assets/${assetId}/download`;

describe("Asset download HTTP route", () => {
    it("returns a signed download URL for an authenticated request", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(endpoint, {
            headers: {
                Authorization: `Bearer ${secret}`,
            },
        });

        assert.equal(response.status, 200);

        assert.deepEqual(await response.json(), {
            success: true,
            download: downloadResult,
        });

        assert.equal(calls.getAssetDownload, 1);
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

        assert.equal(calls.getAssetDownload, 0);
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

        assert.equal(calls.getAssetDownload, 0);
    });

    it("rejects access to a different environment", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(
            `/applications/${applicationId}/environments/another_env/assets/${assetId}/download`,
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

        assert.equal(calls.getAssetDownload, 0);
    });

    it("returns 404 when the asset does not exist", async () => {
        const db = {
            applicationCredential: {
                findUnique: async () => ({
                    id: "credential_test",
                    environmentId,
                    scopes: ["assets.read"],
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

        const getAssetDownloadFn = async () => {
            throw new AssetNotFoundError();
        };

        const app = new Hono();

        app.route(
            "/",
            createAssetDownloadRoute(db, getAssetDownloadFn),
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
    });

    it("returns a safe 500 response when signed URL generation fails", async () => {
        const { app, calls } = createTestApp(
            ["assets.read"],
            true,
        );

        const response = await app.request(endpoint, {
            headers: {
                Authorization: `Bearer ${secret}`,
            },
        });

        assert.equal(response.status, 500);

        const responseBody = await response.text();

        assert.deepEqual(JSON.parse(responseBody), {
            success: false,
            message: "Failed to generate asset download URL.",
        });

        assert.equal(calls.getAssetDownload, 1);

        assert.ok(!responseBody.includes("Storage credentials"));
    });

});
