import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AssetStatus, type PrismaClient } from "@prisma/client";

import { env } from "../../lib/env";
import { reconcileOrphanStorageObjects } from "./reconcile-orphan-storage-objects.service";
import type { StorageProvider } from "../storage/storage.interface";

function createDb(options?: {
    findFirstResponses?: Array<{ id: string } | null>;
    findFirstError?: Error;
}) {
    const calls: {
        findFirst: unknown[];
    } = {
        findFirst: [],
    };

    let findFirstCallCount = 0;

    const db = {
        asset: {
            findFirst: async (args: unknown) => {
                calls.findFirst.push(args);

                if (options?.findFirstError) {
                    throw options.findFirstError;
                }

                const response =
                    options?.findFirstResponses?.[findFirstCallCount] ?? null;

                findFirstCallCount++;

                return response;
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
    deleteErrors?: Array<Error | null>;
}) {
    const calls: {
        delete: unknown[];
        list: unknown[];
    } = {
        delete: [],
        list: [],
    };

    let listCallCount = 0;
    let deleteCallCount = 0;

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

            const response =
                options?.listResponses?.[listCallCount] ?? [];

            listCallCount++;

            return response;
        },

        delete: async (args: unknown) => {
            calls.delete.push(args);

            const error = options?.deleteErrors?.[deleteCallCount];

            deleteCallCount++;

            if (error) {
                throw error;
            }

            if (options?.deleteError) {
                throw options.deleteError;
            }
        },

        getSignedUrl: async () => "https://example.test/signed",
        
    } as unknown as StorageProvider;
    

    return { storage, calls };
}

describe("Reconcile orphan storage objects service", () => {
it("deletes an old storage object when no asset record exists", async () => {
    const storageKey = "env_test/orphan.png";

    const { db, calls: dbCalls } = createDb({
        findFirstResponses: [null, null],
    });

    const { storage, calls: storageCalls } = createStorage({
        listResponses: [
            [
                {
                    storageKey,
                    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
                    isFolder: false,
                },
            ],
        ],
    });

    const result = await reconcileOrphanStorageObjects(
        {},
        db,
        storage,
    );

    assert.deepEqual(result, {
        scanned: 1,
        skippedUnknownTimestamp: 0,
        skippedRecent: 0,
        matchedAssets: 0,
        deleted: 1,
        deletionErrors: 0,
    });

    assert.equal(dbCalls.findFirst.length, 2);

    const lookup = dbCalls.findFirst[0] as {
        where: {
            storageProvider: string;
            storageBucket: string;
            storageKey: string;
            status: {
                in: AssetStatus[];
            };
        };
    };

    assert.deepEqual(lookup.where, {
        storageProvider: env.ASSET_STORAGE_PROVIDER,
        storageBucket: env.SUPABASE_STORAGE_BUCKET,
        storageKey,
        status: {
            in: [
                AssetStatus.UPLOADING,
                AssetStatus.READY,
                AssetStatus.DELETING,
            ],
        },
    });

    assert.deepEqual(storageCalls.delete, [
        { storageKey },
    ]);

    assert.equal(dbCalls.findFirst.length, 2);

    for (const call of dbCalls.findFirst) {
        const lookup = call as {
            where: {
                status: {
                    in: AssetStatus[];
                };
            };
        };

        assert.deepEqual(lookup.where.status.in, [
            AssetStatus.UPLOADING,
            AssetStatus.READY,
            AssetStatus.DELETING,
        ]);
    }
});

    it("preserves a storage object when an asset record exists", async () => {
        const storageKey = "env_test/owned.png";

        const { db, calls: dbCalls } = createDb({
            findFirstResponses: [
                { id: "asset_123" },
            ],
        });

        const { storage, calls: storageCalls } = createStorage({
            listResponses: [
                [
                    {
                        storageKey,
                        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
                        isFolder: false,
                    },
                ],
            ],
        });

        const result = await reconcileOrphanStorageObjects(
            {},
            db,
            storage,
        );

        assert.equal(result.matchedAssets, 1);
        assert.equal(result.deleted, 0);
        assert.equal(dbCalls.findFirst.length, 1);
        assert.equal(storageCalls.delete.length, 0);
    });

    it("skips a recent storage object", async () => {
        const storageKey = "env_test/recent.png";

        const { db, calls: dbCalls } = createDb();

        const { storage, calls: storageCalls } = createStorage({
            listResponses: [
                [
                    {
                        storageKey,
                        createdAt: new Date(),
                        isFolder: false,
                    },
                ],
            ],
        });

        const result = await reconcileOrphanStorageObjects(
            {},
            db,
            storage,
        );

        assert.equal(result.skippedRecent, 1);
        assert.equal(result.deleted, 0);
        assert.equal(dbCalls.findFirst.length, 0);
        assert.equal(storageCalls.delete.length, 0);
    });

    it("preserves a storage object when its creation timestamp is unknown", async () => {
        const storageKey = "env_test/unknown-date.png";

        const { db, calls: dbCalls } = createDb();

        const { storage, calls: storageCalls } = createStorage({
            listResponses: [
                [
                    {
                        storageKey,
                        createdAt: null,
                        isFolder: false,
                    },
                ],
            ],
        });

        const result = await reconcileOrphanStorageObjects(
            {},
            db,
            storage,
        );

        assert.equal(result.skippedUnknownTimestamp, 1);
        assert.equal(result.deleted, 0);
        assert.equal(dbCalls.findFirst.length, 0);
        assert.equal(storageCalls.delete.length, 0);
    });

    it("recursively scans folders and deletes old orphan objects", async () => {
        const storageKey = "env_test/images/orphan.png";

        const { db } = createDb({
            findFirstResponses: [null, null],
        });

        const { storage, calls: storageCalls } = createStorage({
            listResponses: [
                [
                    {
                        storageKey: "env_test",
                        createdAt: null,
                        isFolder: true,
                    },
                ],
                [
                    {
                        storageKey: "env_test/images",
                        createdAt: null,
                        isFolder: true,
                    },
                ],
                [
                    {
                        storageKey,
                        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
                        isFolder: false,
                    },
                ],
            ],
        });

        const result = await reconcileOrphanStorageObjects(
            {},
            db,
            storage,
        );

        assert.equal(result.scanned, 1);
        assert.equal(result.deleted, 1);

        assert.deepEqual(storageCalls.delete, [
            { storageKey },
        ]);

        assert.deepEqual(
            storageCalls.list.map((call) => (call as { prefix: string }).prefix),
            ["", "env_test", "env_test/images"],
        );
    });

    it("preserves an object if an asset record appears during ownership recheck", async () => {
        const storageKey = "env_test/race.png";

        const { db, calls: dbCalls } = createDb({
            findFirstResponses: [
                null,
                { id: "asset_created_during_scan" },
            ],
        });

        const { storage, calls: storageCalls } = createStorage({
            listResponses: [
                [
                    {
                        storageKey,
                        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
                        isFolder: false,
                    },
                ],
            ],
        });

        const result = await reconcileOrphanStorageObjects(
            {},
            db,
            storage,
        );

        assert.equal(result.matchedAssets, 1);
        assert.equal(result.deleted, 0);
        assert.equal(dbCalls.findFirst.length, 2);
        assert.equal(storageCalls.delete.length, 0);
    });

    it("propagates database lookup errors without deleting storage objects", async () => {
        const storageKey = "env_test/db-error.png";
        const databaseError = new Error("Database unavailable");

        const { db, calls: dbCalls } = createDb({
            findFirstError: databaseError,
        });

        const { storage, calls: storageCalls } = createStorage({
            listResponses: [
                [
                    {
                        storageKey,
                        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
                        isFolder: false,
                    },
                ],
            ],
        });

        await assert.rejects(
            reconcileOrphanStorageObjects({}, db, storage),
            databaseError,
        );

        assert.equal(dbCalls.findFirst.length, 1);
        assert.equal(storageCalls.delete.length, 0);
    });

    it("counts storage deletion failures and continues reconciliation", async () => {
        const firstKey = "env_test/failing.png";
        const secondKey = "env_test/success.png";

        const { db, calls: dbCalls } = createDb({
            findFirstResponses: [
                null,
                null,
                null,
                null,
            ],
        });

        const { storage, calls: storageCalls } = createStorage({
            deleteError: new Error("Storage deletion failed"),
            listResponses: [
                [
                    {
                        storageKey: firstKey,
                        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
                        isFolder: false,
                    },
                    {
                        storageKey: secondKey,
                        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
                        isFolder: false,
                    },
                ],
            ],
        });

        const result = await reconcileOrphanStorageObjects(
            {},
            db,
            storage,
        );

        assert.equal(result.scanned, 2);
        assert.equal(result.deleted, 0);
        assert.equal(result.deletionErrors, 2);
        assert.equal(dbCalls.findFirst.length, 4);
        assert.equal(storageCalls.delete.length, 2);
    });

    it("propagates storage listing errors without attempting deletion", async () => {
        const listingError = new Error("Storage listing failed");

        const { db, calls: dbCalls } = createDb();

        const { storage, calls: storageCalls } = createStorage({
            listError: listingError,
        });

        await assert.rejects(
            reconcileOrphanStorageObjects({}, db, storage),
            listingError,
        );

        assert.equal(storageCalls.list.length, 1);
        assert.equal(storageCalls.delete.length, 0);
        assert.equal(dbCalls.findFirst.length, 0);
    });

    it("fetches subsequent pages when a listing page is full", async () => {
        const { db } = createDb();

        const { storage, calls: storageCalls } = createStorage({
            listResponses: [
                [
                    {
                        storageKey: "env_test/first.png",
                        createdAt: null,
                        isFolder: false,
                    },
                ],
                [
                    {
                        storageKey: "env_test/second.png",
                        createdAt: null,
                        isFolder: false,
                    },
                ],
                [],
            ],
        });

        const result = await reconcileOrphanStorageObjects(
            { batchSize: 1 },
            db,
            storage,
        );

        assert.equal(result.scanned, 2);
        assert.equal(storageCalls.list.length, 3);

        assert.deepEqual(
            storageCalls.list.map((call) => ({
                prefix: (call as { prefix: string }).prefix,
                limit: (call as { limit: number }).limit,
                offset: (call as { offset: number }).offset,
            })),
            [
                { prefix: "", limit: 1, offset: 0 },
                { prefix: "", limit: 1, offset: 1 },
                { prefix: "", limit: 1, offset: 2 },
            ],
        );
    });

    it("caps the requested batch size at the maximum", async () => {
        const { db } = createDb();

        const { storage, calls: storageCalls } = createStorage({
            listResponses: [[]],
        });

        await reconcileOrphanStorageObjects(
            { batchSize: 1000 },
            db,
            storage,
        );

        assert.deepEqual(storageCalls.list, [
            {
                prefix: "",
                limit: 500,
                offset: 0,
            },
        ]);
    });

    it("uses the default batch size when none is provided", async () => {
        const { db } = createDb();

        const { storage, calls: storageCalls } = createStorage({
            listResponses: [[]],
        });

        await reconcileOrphanStorageObjects(
            {},
            db,
            storage,
        );

        assert.deepEqual(storageCalls.list, [
            {
                prefix: "",
                limit: 100,
                offset: 0,
            },
        ]);
    });

    it("normalises invalid and fractional batch sizes", async () => {
        const testCases = [
            { batchSize: 0, expected: 1 },
            { batchSize: -10, expected: 1 },
            { batchSize: 2.9, expected: 2 },
            { batchSize: Number.POSITIVE_INFINITY, expected: 100 },
            { batchSize: Number.NaN, expected: 100 },
        ];

        for (const testCase of testCases) {
            const { db } = createDb();

            const { storage, calls: storageCalls } = createStorage({
                listResponses: [[]],
            });

            await reconcileOrphanStorageObjects(
                { batchSize: testCase.batchSize },
                db,
                storage,
            );

            assert.equal(
                (storageCalls.list[0] as { limit: number }).limit,
                testCase.expected,
                `Unexpected batch size for ${testCase.batchSize}`,
            );
        }
    });

    it("reports successful and failed deletions independently", async () => {
        const firstKey = "env_test/failing.png";
        const secondKey = "env_test/success.png";

        const { db } = createDb({
            findFirstResponses: [
                null,
                null,
                null,
                null,
            ],
        });

        const { storage, calls: storageCalls } = createStorage({
            deleteErrors: [
                new Error("First deletion failed"),
                null,
            ],
            listResponses: [
                [
                    {
                        storageKey: firstKey,
                        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
                        isFolder: false,
                    },
                    {
                        storageKey: secondKey,
                        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
                        isFolder: false,
                    },
                ],
            ],
        });

        const result = await reconcileOrphanStorageObjects(
            {},
            db,
            storage,
        );

        assert.equal(result.scanned, 2);
        assert.equal(result.deleted, 1);
        assert.equal(result.deletionErrors, 1);

        assert.deepEqual(storageCalls.delete, [
            { storageKey: firstKey },
            { storageKey: secondKey },
        ]);
    });

    it("does not skip objects when deleting files would shift offset pages", async () => {
        const oldDate = new Date(Date.now() - 2 * 60 * 60 * 1000);

        const remainingObjects = [
            {
                storageKey: "env_test/first.png",
                createdAt: oldDate,
                isFolder: false,
            },
            {
                storageKey: "env_test/second.png",
                createdAt: oldDate,
                isFolder: false,
            },
            {
                storageKey: "env_test/third.png",
                createdAt: oldDate,
                isFolder: false,
            },
        ];

        const { db } = createDb({
            findFirstResponses: Array(6).fill(null),
        });

        const listCalls: Array<{
            prefix: string;
            limit: number;
            offset: number;
        }> = [];

        const deletedKeys: string[] = [];

        const storage = {
            upload: async () => { },
            download: async () => new Uint8Array(),
            getSignedUrl: async () => "https://example.test/signed",
            list: async (args: {
                prefix: string;
                limit: number;
                offset: number;
            }) => {
                listCalls.push(args);

                return remainingObjects.slice(
                    args.offset,
                    args.offset + args.limit,
                );
            },
            delete: async (args: { storageKey: string }) => {
                deletedKeys.push(args.storageKey);

                const index = remainingObjects.findIndex(
                    (object) => object.storageKey === args.storageKey,
                );

                if (index !== -1) {
                    remainingObjects.splice(index, 1);
                }
            },
        } as unknown as StorageProvider;

        const result = await reconcileOrphanStorageObjects(
            { batchSize: 2 },
            db,
            storage,
        );

        assert.equal(result.scanned, 3);
        assert.equal(result.deleted, 3);

        assert.deepEqual(deletedKeys, [
            "env_test/first.png",
            "env_test/second.png",
            "env_test/third.png",
        ]);

        assert.deepEqual(
            listCalls.map(({ offset }) => offset),
            [0, 2],
        );

        assert.equal(remainingObjects.length, 0);
    });
});