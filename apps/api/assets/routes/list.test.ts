
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { AssetStatus, type PrismaClient } from "@prisma/client";

import { createListAssetsRoute } from "./list";

const applicationId = "app_test";
const environmentId = "env_test";
const secret = "lgfx_test_credential";

const assets = [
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
];

const listingResult = {
    assets,
    pagination: {
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
    },
};

function createTestApp(scopes: string[] = ["assets.read"]) {
    const calls = {
        listAssets: 0,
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
        createListAssetsRoute(db, listAssetsFn),
    );

    return { app, calls };
}

const endpoint =
    `/applications/${applicationId}/environments/${environmentId}/assets`;

describe("List assets HTTP route", () => {
    it("returns assets and pagination for an authenticated request", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(endpoint, {
            headers: {
                Authorization: `Bearer ${secret}`,
            },
        });

        assert.equal(response.status, 200);

        const body = await response.json();

        assert.deepEqual(body, {
            success: true,
            message: "Assets retrieved successfully.",
            ...JSON.parse(JSON.stringify(listingResult)),
        });

        assert.equal(calls.listAssets, 1);
        assert.deepEqual(calls.lastInput, {
            page: 1,
            limit: 20,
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

        assert.equal(calls.listAssets, 0);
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

        assert.equal(calls.listAssets, 0);
    });

    it("rejects access to a different environment", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(
            `/applications/${applicationId}/environments/another_env/assets`,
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

        assert.equal(calls.listAssets, 0);
    });

    it("rejects invalid pagination query parameters", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(
            `${endpoint}?page=0&limit=200`,
            {
                headers: {
                    Authorization: `Bearer ${secret}`,
                },
            },
        );

        assert.equal(response.status, 400);

        const body = await response.json();

        assert.equal(body.success, false);
        assert.equal(
            body.message,
            "Invalid asset query parameters.",
        );

        assert.equal(calls.listAssets, 0);
    });

    it("passes valid pagination query parameters to the service", async () => {
        const { app, calls } = createTestApp();

        const response = await app.request(
            `${endpoint}?page=2&limit=10`,
            {
                headers: {
                    Authorization: `Bearer ${secret}`,
                },
            },
        );

        assert.equal(response.status, 200);
        assert.deepEqual(calls.lastInput, {
            page: 2,
            limit: 10,
        });
    });
});
