
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AssetStatus, type PrismaClient } from "@prisma/client";

import {
    getAssetDownload,
} from "./get-asset-download.service";
import {
    AssetNotFoundError,
} from "./get-asset.service";
import type { StorageProvider } from "../storage/storage.interface";

const applicationId = "app_test";
const environmentId = "env_test";
const assetId = "asset_test";

const readyAsset = {
    id: assetId,
    environmentId,
    storageKey: `${environmentId}/asset-random-key`,
    originalFilename: "image.png",
};

const expectedSignedUrl = "https://storage.example.com/signed/image.png";

function createDb(options?: {
    application?: { id: string } | null;
    environment?: { id: string } | null;
    asset?: typeof readyAsset | null;
}) {
    const calls: {
        applicationFindFirst?: unknown;
        environmentFindFirst?: unknown;
        assetFindFirst?: unknown;
    } = {};

    const db = {
        application: {
            findFirst: async (args: unknown) => {
                calls.applicationFindFirst = args;
                return options?.application === undefined
                    ? { id: applicationId }
                    : options.application;
            },
        },
        applicationEnvironment: {
            findFirst: async (args: unknown) => {
                calls.environmentFindFirst = args;
                return options?.environment === undefined
                    ? { id: environmentId }
                    : options.environment;
            },
        },
        asset: {
            findFirst: async (args: unknown) => {
                calls.assetFindFirst = args;

                const asset = options?.asset === undefined
                    ? readyAsset
                    : options.asset;

                const requestedEnvironmentId = (
                    args as { where: { environmentId: string } }
                ).where.environmentId;

                return asset?.environmentId === requestedEnvironmentId
                    ? asset
                    : null;
            },
        },
    } as unknown as PrismaClient;

    return { db, calls };
}

function createStorage(options?: {
    signedUrl?: string;
    error?: Error;
}) {
    const calls: { getSignedUrl?: unknown } = {};

    const storage = {
        getSignedUrl: async (input: unknown) => {
            calls.getSignedUrl = input;

            if (options?.error) {
                throw options.error;
            }

            return options?.signedUrl ?? expectedSignedUrl;
        },
    } as unknown as StorageProvider;

    return { storage, calls };
}

describe("Get asset download service", () => {
    it("generates a signed download URL for a READY asset", async () => {
        const { db, calls: dbCalls } = createDb();
        const { storage, calls: storageCalls } = createStorage();
        const before = Date.now();

        const result = await getAssetDownload(
            { applicationId, environmentId, assetId },
            db,
            storage,
        );

        const after = Date.now();

        assert.equal(result.assetId, assetId);
        assert.equal(result.downloadUrl, expectedSignedUrl);
        assert.equal(result.expiresInSeconds, 60);

        const expiresAt = new Date(result.expiresAt).getTime();

        assert.ok(expiresAt >= before + 60_000);
        assert.ok(expiresAt <= after + 60_000);

        assert.deepEqual(dbCalls.applicationFindFirst, {
            where: {
                id: applicationId,
                status: "ACTIVE",
                deletedAt: null,
            },
            select: { id: true },
        });

        assert.deepEqual(dbCalls.environmentFindFirst, {
            where: {
                id: environmentId,
                applicationId,
                status: "ACTIVE",
                deletedAt: null,
            },
            select: { id: true },
        });

        assert.deepEqual(dbCalls.assetFindFirst, {
            where: {
                id: assetId,
                environmentId,
                status: AssetStatus.READY,
                deletedAt: null,
            },
            select: {
                id: true,
                storageKey: true,
                originalFilename: true,
            },
        });

        assert.deepEqual(storageCalls.getSignedUrl, {
            storageKey: readyAsset.storageKey,
            expiresInSeconds: 60,
            downloadFilename: readyAsset.originalFilename,
        });
    });

    it("rejects a missing or inactive application", async () => {
        const { db, calls } = createDb({ application: null });
        const { storage, calls: storageCalls } = createStorage();

        await assert.rejects(
            getAssetDownload(
                { applicationId, environmentId, assetId },
                db,
                storage,
            ),
            (error: unknown) => {
                assert.ok(error instanceof AssetNotFoundError);
                assert.equal(
                    error.message,
                    "Application not found or inactive.",
                );
                return true;
            },
        );

        assert.equal(calls.environmentFindFirst, undefined);
        assert.equal(calls.assetFindFirst, undefined);
        assert.equal(storageCalls.getSignedUrl, undefined);
    });

    it("rejects a missing or inactive environment", async () => {
        const { db, calls } = createDb({ environment: null });
        const { storage, calls: storageCalls } = createStorage();

        await assert.rejects(
            getAssetDownload(
                { applicationId, environmentId, assetId },
                db,
                storage,
            ),
            (error: unknown) => {
                assert.ok(error instanceof AssetNotFoundError);
                assert.equal(
                    error.message,
                    "Environment not found or inactive.",
                );
                return true;
            },
        );

        assert.equal(calls.assetFindFirst, undefined);
        assert.equal(storageCalls.getSignedUrl, undefined);
    });

    it("rejects a missing, non-READY, or deleted asset", async () => {
        const { db } = createDb({ asset: null });
        const { storage, calls } = createStorage();

        await assert.rejects(
            getAssetDownload(
                { applicationId, environmentId, assetId },
                db,
                storage,
            ),
            (error: unknown) => {
                assert.ok(error instanceof AssetNotFoundError);
                assert.equal(error.message, "Asset not found.");
                return true;
            },
        );

        assert.equal(calls.getSignedUrl, undefined);
    });

    it("does not generate a URL when the asset belongs to another environment", async () => {
        const otherEnvironmentId = "env_other";

        const { db, calls } = createDb({
            asset: {
                ...readyAsset,
                environmentId: otherEnvironmentId,
            } as typeof readyAsset,
        });

        const { storage, calls: storageCalls } = createStorage();

        await assert.rejects(
            getAssetDownload(
                { applicationId, environmentId, assetId },
                db,
                storage,
            ),
            (error: unknown) => {
                assert.ok(error instanceof AssetNotFoundError);
                return true;
            },
        );

        assert.deepEqual(calls.assetFindFirst, {
            where: {
                id: assetId,
                environmentId,
                status: AssetStatus.READY,
                deletedAt: null,
            },
            select: {
                id: true,
                storageKey: true,
                originalFilename: true,
            },
        });

        assert.equal(storageCalls.getSignedUrl, undefined);
    });

    it("propagates storage provider failures", async () => {
        const storageError = new Error("Storage unavailable");

        const { db } = createDb();
        const { storage, calls } = createStorage({
            error: storageError,
        });

        await assert.rejects(
            getAssetDownload(
                { applicationId, environmentId, assetId },
                db,
                storage,
            ),
            (error: unknown) => {
                assert.equal(error, storageError);
                return true;
            },
        );

        assert.deepEqual(calls.getSignedUrl, {
            storageKey: readyAsset.storageKey,
            expiresInSeconds: 60,
            downloadFilename: readyAsset.originalFilename,
        });
    });
});
