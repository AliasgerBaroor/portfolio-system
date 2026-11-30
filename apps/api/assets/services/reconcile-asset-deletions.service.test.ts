import { AssetStatus } from "@prisma/client";
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import type { PrismaClient } from "@prisma/client";
import type { StorageProvider } from "../storage/storage.interface";

import { reconcileAssetDeletions } from "./reconcile-asset-deletions.service";

describe("Asset deletion reconciliation", () => {
    it("deletes the storage object and marks the asset as DELETED", async () => {
        const asset = {
            id: "asset-1",
            storageKey: "environment-1/asset-1",
        };

        const updateCalls: Array<{
            where: Record<string, unknown>;
            data: Record<string, unknown>;
        }> = [];

        const db = {
            asset: {
                findMany: async () => [asset],
                updateMany: async (args: {
                    where: Record<string, unknown>;
                    data: Record<string, unknown>;
                }) => {
                    updateCalls.push(args);
                    return { count: 1 };
                },
            },
        } as unknown as PrismaClient;

        const deletedStorageKeys: string[] = [];

        const storage = {
            delete: async ({ storageKey }: { storageKey: string }) => {
                deletedStorageKeys.push(storageKey);
            },
        } as unknown as StorageProvider;

        const result = await reconcileAssetDeletions(
            {},
            db,
            storage,
        );

        assert.deepEqual(result, {
            scanned: 1,
            claimed: 1,
            completed: 1,
            failed: 0,
            ownershipLost: 0,
        });

        assert.deepEqual(deletedStorageKeys, [
            "environment-1/asset-1",
        ]);

        assert.equal(updateCalls.length, 2);

        const completionCall = updateCalls[1];

        assert.ok(completionCall, "Expected completion update call");

        assert.equal(completionCall.data.status, AssetStatus.DELETED);
        assert.equal(completionCall.data.deletionLeaseToken, null);
        assert.equal(completionCall.data.deletionLeaseExpiresAt, null);
        assert.ok(completionCall.data.deletedAt instanceof Date);
        assert.ok(completionCall.where.deletionLeaseExpiresAt);
    });

    it("preserves the deletion lease when storage deletion fails", async () => {
        const asset = {
            id: "asset-2",
            storageKey: "environment-1/asset-2",
        };

        const updateCalls: Array<{
            where: Record<string, unknown>;
            data: Record<string, unknown>;
        }> = [];

        const db = {
            asset: {
                findMany: async () => [asset],
                updateMany: async (args: {
                    where: Record<string, unknown>;
                    data: Record<string, unknown>;
                }) => {
                    updateCalls.push(args);
                    return { count: 1 };
                },
            },
        } as unknown as PrismaClient;

        const storage = {
            delete: async () => {
                throw new Error("Storage unavailable");
            },
        } as unknown as StorageProvider;

        const result = await reconcileAssetDeletions(
            {},
            db,
            storage,
        );

        assert.deepEqual(result, {
            scanned: 1,
            claimed: 1,
            completed: 0,
            failed: 1,
            ownershipLost: 0,
        });

        // Only the lease claim update should have happened.
        assert.equal(updateCalls.length, 1);

        const claimCall = updateCalls[0];
        assert.ok(claimCall);

        assert.equal(typeof claimCall.data.deletionLeaseToken, "string");
        assert.ok(
            claimCall.data.deletionLeaseExpiresAt instanceof Date,
        );

        // No completion update: the lease remains available for retry
        // after it expires.
    });

    it("does not complete an asset when deletion lease ownership is lost", async () => {
        const asset = {
            id: "asset-3",
            storageKey: "environment-1/asset-3",
        };

        let updateCount = 0;

        const db = {
            asset: {
                findMany: async () => [asset],
                updateMany: async () => {
                    updateCount++;

                    // Claim succeeds, completion loses ownership.
                    return {
                        count: updateCount === 1 ? 1 : 0,
                    };
                },
            },
        } as unknown as PrismaClient;

        const deletedStorageKeys: string[] = [];

        const storage = {
            delete: async ({ storageKey }: { storageKey: string }) => {
                deletedStorageKeys.push(storageKey);
            },
        } as unknown as StorageProvider;

        const result = await reconcileAssetDeletions(
            {},
            db,
            storage,
        );

        assert.deepEqual(result, {
            scanned: 1,
            claimed: 1,
            completed: 0,
            failed: 0,
            ownershipLost: 1,
        });

        assert.deepEqual(deletedStorageKeys, [
            "environment-1/asset-3",
        ]);

        assert.equal(updateCount, 2);
    });

    it("skips an asset when another worker already owns its deletion lease", async () => {
        const asset = {
            id: "asset-4",
            storageKey: "environment-1/asset-4",
        };

        let updateCalls = 0;
        let storageDeleteCalls = 0;

        const db = {
            asset: {
                findMany: async () => [asset],
                updateMany: async () => {
                    updateCalls++;

                    // Another worker already claimed the asset.
                    return { count: 0 };
                },
            },
        } as unknown as PrismaClient;

        const storage = {
            delete: async () => {
                storageDeleteCalls++;
            },
        } as unknown as StorageProvider;

        const result = await reconcileAssetDeletions(
            {},
            db,
            storage,
        );

        assert.deepEqual(result, {
            scanned: 1,
            claimed: 0,
            completed: 0,
            failed: 0,
            ownershipLost: 0,
        });

        assert.equal(updateCalls, 1);
        assert.equal(storageDeleteCalls, 0);
    });

    it("uses the default batch size for non-finite batch size values", async () => {
        let receivedTake: number | undefined;

        const db = {
            asset: {
                findMany: async (args: { take: number }) => {
                    receivedTake = args.take;
                    return [];
                },
                updateMany: async () => ({ count: 0 }),
            },
        } as unknown as PrismaClient;

        const storage = {
            delete: async () => { },
        } as unknown as StorageProvider;

        const result = await reconcileAssetDeletions(
            { batchSize: Number.NaN },
            db,
            storage,
        );

        assert.equal(receivedTake, 20);
        assert.equal(result.scanned, 0);
    });

    it("clamps and truncates batch sizes to the supported range", async () => {
        const receivedValues: number[] = [];

        const db = {
            asset: {
                findMany: async (args: { take: number }) => {
                    receivedValues.push(args.take);
                    return [];
                },
                updateMany: async () => ({ count: 0 }),
            },
        } as unknown as PrismaClient;

        const storage = {
            delete: async () => { },
        } as unknown as StorageProvider;

        await reconcileAssetDeletions({ batchSize: 0 }, db, storage);
        await reconcileAssetDeletions({ batchSize: -5 }, db, storage);
        await reconcileAssetDeletions({ batchSize: 2.9 }, db, storage);
        await reconcileAssetDeletions({ batchSize: 500 }, db, storage);

        assert.deepEqual(receivedValues, [1, 1, 2, 100]);
    });

    it("keeps deletion retryable when database completion fails", async () => {
        const asset = {
            id: "asset-1",
            storageKey: "environment-1/object-1",
        };

        let updateCallCount = 0;

        const updateMany = async () => {
            updateCallCount++;

            if (updateCallCount === 1) {
                return { count: 1 };
            }

            throw new Error("Database unavailable");
        };

        let storageDeleteCalls = 0;

        const deleteStorage = async () => {
            storageDeleteCalls++;
        };

        const db = {
            asset: {
                findMany: async () => [asset],
                updateMany,
            },
        } as unknown as PrismaClient;

        const storage = {
            delete: deleteStorage,
        } as unknown as StorageProvider;

        const result = await reconcileAssetDeletions(
            {},
            db,
            storage,
        );

        assert.deepEqual(result, {
            scanned: 1,
            claimed: 1,
            completed: 0,
            failed: 1,
            ownershipLost: 0,
        });

        assert.equal(storageDeleteCalls, 1);
        assert.equal(updateCallCount, 2);
    });
});