
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AssetStatus, type PrismaClient } from "@prisma/client";

import { reconcileStaleAssetUploads } from "./reconcile-stale-asset-uploads.service";
import type { StorageProvider } from "../storage/storage.interface";

const assetId = "asset_test";
const storageKey = "env_test/asset_test.png";

const staleAsset = {
    id: assetId,
    storageKey,
    uploadLeaseToken: "original-upload-token",
    uploadLeaseExpiresAt: new Date(Date.now() - 30 * 60 * 1000),
};

function createDb(options?: {
    candidates?: typeof staleAsset[];
    claimCount?: number;
    completionCount?: number;
    updateError?: Error;
}) {
    const calls: {
        findMany?: unknown;
        updateMany: unknown[];
    } = {
        updateMany: [],
    };

    let updateCount = 0;

    const db = {
        asset: {
            findMany: async (args: unknown) => {
                calls.findMany = args;
                return options?.candidates ?? [staleAsset];
            },

            updateMany: async (args: unknown) => {
                calls.updateMany.push(args);

                if (options?.updateError) {
                    throw options.updateError;
                }

                updateCount++;

                if (updateCount === 1) {
                    return { count: options?.claimCount ?? 1 };
                }

                return { count: options?.completionCount ?? 1 };
            },
        },
    } as unknown as PrismaClient;

    return { db, calls };
}

function createStorage(options?: {
    deleteError?: Error;
    listError?: Error;
    listResponses?: Array<Array<{
        storageKey: string;
        createdAt: Date | null;
        isFolder: boolean;
    }>>;
}) {
    const calls: {
        delete: unknown[];
        list: unknown[];
    } = {
        delete: [],
        list: [],
    };

    let listCallCount = 0;

    const storage = {
        upload: async () => { },
        download: async () => new Uint8Array(),

        list: async (args: {
            prefix: string;
            limit: number;
            offset: number;
        }) => {
            calls.list.push(args);

            if (options?.listError) {
                throw options.listError;
            }

            const response = options?.listResponses?.[listCallCount] ?? [];

            listCallCount++;

            return response;
        },

        delete: async (args: unknown) => {
            calls.delete.push(args);

            if (options?.deleteError) {
                throw options.deleteError;
            }
        },

        getSignedUrl: async () => "https://example.test/signed",
    } as unknown as StorageProvider;

    return { storage, calls };
}

describe("Reconcile stale asset uploads service", () => {
    it("claims a stale upload, deletes its object, and marks it FAILED", async () => {
        const { db, calls: dbCalls } = createDb();
        const { storage, calls: storageCalls } = createStorage();

        const result = await reconcileStaleAssetUploads(
            {},
            db,
            storage,
        );

        assert.deepEqual(result, {
            scanned: 1,
            claimed: 1,
            markedFailed: 1,
            recoveryErrors: 0,
            ownershipLost: 0,
        });

        assert.ok(dbCalls.findMany);

        assert.equal(dbCalls.updateMany.length, 2);

        const claim = dbCalls.updateMany[0] as {
            where: {
                id: string;
                status: AssetStatus;
                uploadLeaseToken: string;
                uploadLeaseExpiresAt: Date;
            };
            data: {
                uploadLeaseToken: string;
                uploadLeaseExpiresAt: Date;
            };
        };

        assert.equal(claim.where.id, assetId);
        assert.equal(claim.where.status, AssetStatus.UPLOADING);
        assert.equal(
            claim.where.uploadLeaseToken,
            staleAsset.uploadLeaseToken,
        );
        assert.ok(claim.data.uploadLeaseToken);
        assert.notEqual(
            claim.data.uploadLeaseToken,
            staleAsset.uploadLeaseToken,
        );
        assert.ok(claim.data.uploadLeaseExpiresAt instanceof Date);

        assert.deepEqual(storageCalls.delete, [
            { storageKey },
        ]);

        const completion = dbCalls.updateMany[1] as {
            where: {
                id: string;
                status: AssetStatus;
                uploadLeaseToken: string;
            };
            data: {
                status: AssetStatus;
                uploadLeaseToken: null;
                uploadLeaseExpiresAt: null;
            };
        };

        assert.equal(completion.where.id, assetId);
        assert.equal(
            completion.where.status,
            AssetStatus.UPLOADING,
        );
        assert.equal(
            completion.where.uploadLeaseToken,
            claim.data.uploadLeaseToken,
        );

        assert.equal(completion.data.status, AssetStatus.FAILED);
        assert.equal(completion.data.uploadLeaseToken, null);
        assert.equal(completion.data.uploadLeaseExpiresAt, null);
    });

    it("skips an asset when another process has already claimed it", async () => {
        const { db, calls: dbCalls } = createDb({
            claimCount: 0,
        });

        const { storage, calls: storageCalls } = createStorage();

        const result = await reconcileStaleAssetUploads(
            {},
            db,
            storage,
        );

        assert.deepEqual(result, {
            scanned: 1,
            claimed: 0,
            markedFailed: 0,
            recoveryErrors: 0,
            ownershipLost: 0,
        });

        assert.equal(dbCalls.updateMany.length, 1);
        assert.equal(storageCalls.delete.length, 0);
    });

    it("keeps the recovery lease when storage deletion fails", async () => {
        const storageError = new Error("Storage deletion failed");

        const { db, calls: dbCalls } = createDb();

        const { storage, calls: storageCalls } = createStorage({
            deleteError: storageError,
        });

        const result = await reconcileStaleAssetUploads(
            {},
            db,
            storage,
        );

        assert.deepEqual(result, {
            scanned: 1,
            claimed: 1,
            markedFailed: 0,
            recoveryErrors: 1,
            ownershipLost: 0,
        });

        assert.equal(dbCalls.updateMany.length, 1);
        assert.equal(storageCalls.delete.length, 1);
    });

    it("does nothing when there are no stale uploads", async () => {
        const { db, calls: dbCalls } = createDb({
            candidates: [],
        });

        const { storage, calls: storageCalls } = createStorage();

        const result = await reconcileStaleAssetUploads(
            {},
            db,
            storage,
        );

        assert.deepEqual(result, {
            scanned: 0,
            claimed: 0,
            markedFailed: 0,
            recoveryErrors: 0,
            ownershipLost: 0,
        });

        assert.ok(dbCalls.findMany);
        assert.equal(dbCalls.updateMany.length, 0);
        assert.equal(storageCalls.delete.length, 0);
    });

    it("reports lost ownership when recovery completion cannot update the asset", async () => {
        const { db, calls: dbCalls } = createDb({
            completionCount: 0,
        });

        const { storage, calls: storageCalls } = createStorage();

        const result = await reconcileStaleAssetUploads(
            {},
            db,
            storage,
        );

        assert.deepEqual(result, {
            scanned: 1,
            claimed: 1,
            markedFailed: 0,
            recoveryErrors: 0,
            ownershipLost: 1,
        });

        assert.equal(dbCalls.updateMany.length, 2);
        assert.equal(storageCalls.delete.length, 1);
    });
    it("normalises invalid and fractional batch sizes", async () => {
        const testCases = [
            { batchSize: 0, expected: 1 },
            { batchSize: -10, expected: 1 },
            { batchSize: 2.9, expected: 2 },
            { batchSize: 1000, expected: 100 },
            { batchSize: Number.POSITIVE_INFINITY, expected: 20 },
            { batchSize: Number.NaN, expected: 20 },
        ];

        for (const testCase of testCases) {
            const { db, calls } = createDb({
                candidates: [],
            });

            await reconcileStaleAssetUploads(
                { batchSize: testCase.batchSize },
                db,
                createStorage().storage,
            );

            const query = calls.findMany as {
                take: number;
            };

            assert.equal(
                query.take,
                testCase.expected,
                `Unexpected batch size for ${testCase.batchSize}`,
            );
        }
    });
});
