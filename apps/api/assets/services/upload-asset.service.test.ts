
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AssetStatus, type PrismaClient } from "@prisma/client";

import {
    AssetUploadError,
    uploadAsset,
} from "./upload-asset.service";

import type { StorageProvider } from "../storage/storage.interface";

const applicationId = "app_test";
const environmentId = "env_test";
const credentialId = "credential_test";
const assetId = "asset_test";

const validInput = {
    applicationId,
    environmentId,
    credentialId,
    category: "IMAGE" as const,
    filename: "image.png",
    mimeType: "image/png",
    body: Uint8Array.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
    ]),
};

const uploadingAsset = {
    id: assetId,
    environmentId,
    originalFilename: "image.png",
    mimeType: "image/png",
    sizeBytes: validInput.body.byteLength,
    checksum: "sha256-test",
    status: AssetStatus.UPLOADING,
    createdAt: new Date("2026-01-02T00:00:00.000Z"),
};

const readyAsset = {
    ...uploadingAsset,
    status: AssetStatus.READY,
};

function createDb(options?: {
    application?: { id: string } | null;
    environment?: { id: string } | null;
    credential?: { id: string } | null;
    createResult?: typeof uploadingAsset;
    updateError?: Error;
    updateCount?: number;
}) {
    const calls: {
        assetCreate?: unknown;
        assetUpdateMany?: unknown;
        storageOperations: string[];
    } = {
        storageOperations: [],
    };

    const tx = {
        application: {
            findFirst: async () =>
                options?.application === undefined
                    ? { id: applicationId }
                    : options.application,
        },
        applicationEnvironment: {
            findFirst: async () =>
                options?.environment === undefined
                    ? { id: environmentId }
                    : options.environment,
        },
        applicationCredential: {
            findFirst: async () =>
                options?.credential === undefined
                    ? { id: credentialId }
                    : options.credential,
        },
        asset: {
            create: async (args: unknown) => {
                calls.assetCreate = args;
                return options?.createResult ?? uploadingAsset;
            },
        },
    };

    const db = {
        $transaction: async (
            callback: (transaction: typeof tx) => Promise<unknown>,
        ) => callback(tx),
        asset: {
            updateMany: async (args: unknown) => {
                calls.assetUpdateMany = args;

                if (options?.updateError) {
                    throw options.updateError;
                }

                return { count: options?.updateCount ?? 1 };
            },
        },
    } as unknown as PrismaClient;

    return { db, calls };
}

function createStorage(options?: {
    uploadError?: Error;
    deleteError?: Error;
}) {
    const calls: {
        upload?: unknown;
        delete?: unknown;
    } = {};

    const storage = {
        upload: async (args: unknown) => {
            calls.upload = args;

            if (options?.uploadError) {
                throw options.uploadError;
            }
        },
        download: async () => new Uint8Array(),
        delete: async (args: unknown) => {
            calls.delete = args;

            if (options?.deleteError) {
                throw options.deleteError;
            }
        },
        getSignedUrl: async () => "https://example.test/signed",
    } as unknown as StorageProvider;

    return { storage, calls };
}

describe("Upload asset service", () => {
    it("creates, uploads, and returns a READY asset", async () => {
        const { db, calls: dbCalls } = createDb();
        const { storage, calls: storageCalls } = createStorage();

        const result = await uploadAsset(validInput, db, storage);

        assert.deepEqual(result, readyAsset);

        assert.equal(
            (dbCalls.assetCreate as { data: { status: AssetStatus } })
                .data.status,
            AssetStatus.UPLOADING,
        );

        const completion = dbCalls.assetUpdateMany as {
            where: {
                status: AssetStatus;
                uploadLeaseToken: string;
            };
            data: {
                status: AssetStatus;
                uploadLeaseToken: null;
                uploadLeaseExpiresAt: null;
            };
        };


        const createArgs = dbCalls.assetCreate as {
            data: {
                uploadLeaseToken: string;
                uploadLeaseExpiresAt: Date;
            };
        };

        assert.ok(createArgs.data.uploadLeaseToken);
        assert.ok(createArgs.data.uploadLeaseExpiresAt instanceof Date);
        assert.ok(createArgs.data.uploadLeaseExpiresAt.getTime() > Date.now());

        assert.equal(completion.where.status, AssetStatus.UPLOADING);
        assert.ok(completion.where.uploadLeaseToken);
        assert.equal(completion.data.status, AssetStatus.READY);
        assert.equal(completion.data.uploadLeaseToken, null);
        assert.equal(completion.data.uploadLeaseExpiresAt, null);

        assert.ok(storageCalls.upload);
        assert.equal(storageCalls.delete, undefined);

        assert.equal(
            completion.where.uploadLeaseToken,
            createArgs.data.uploadLeaseToken,
        );
    });

    it("does not delete storage when upload completion has an ambiguous database error", async () => {
        const databaseError = new Error(
            "Database connection lost during completion",
        );

        const { db } = createDb({
            updateError: databaseError,
        });

        const { storage, calls: storageCalls } = createStorage();

        await assert.rejects(
            uploadAsset(validInput, db, storage),
            databaseError,
        );

        assert.ok(storageCalls.upload);

        // The database may have committed READY before the connection failed.
        // Therefore, the service must not assume the upload failed.
        assert.equal(storageCalls.delete, undefined);
    });

    it("rejects invalid metadata before database or storage operations", async () => {
        const { db, calls } = createDb();
        const { storage, calls: storageCalls } = createStorage();

        await assert.rejects(
            uploadAsset({
                ...validInput,
                mimeType: "image/svg+xml",
            }, db, storage),
            (error: unknown) => {
                assert.ok(error instanceof AssetUploadError);
                assert.equal(error.statusCode, 400);
                return true;
            },
        );

        assert.equal(calls.assetCreate, undefined);
        assert.equal(storageCalls.upload, undefined);
    });

    it("rejects invalid binary content before database or storage operations", async () => {
        const { db, calls } = createDb();
        const { storage, calls: storageCalls } = createStorage();

        await assert.rejects(
            uploadAsset({
                ...validInput,
                body: new TextEncoder().encode("not a PNG"),
            }, db, storage),
            (error: unknown) => {
                assert.ok(error instanceof AssetUploadError);
                assert.equal(error.statusCode, 400);
                return true;
            },
        );

        assert.equal(calls.assetCreate, undefined);
        assert.equal(storageCalls.upload, undefined);
    });

    it("rejects a missing application", async () => {
        const { db, calls } = createDb({ application: null });
        const { storage, calls: storageCalls } = createStorage();

        await assert.rejects(
            uploadAsset(validInput, db, storage),
            (error: unknown) => {
                assert.ok(error instanceof AssetUploadError);
                assert.equal(error.statusCode, 404);
                assert.equal(
                    error.message,
                    "Application not found or inactive.",
                );
                return true;
            },
        );

        assert.equal(calls.assetCreate, undefined);
        assert.equal(storageCalls.upload, undefined);
    });

    it("rejects a missing environment", async () => {
        const { db, calls } = createDb({ environment: null });
        const { storage, calls: storageCalls } = createStorage();

        await assert.rejects(
            uploadAsset(validInput, db, storage),
            (error: unknown) => {
                assert.ok(error instanceof AssetUploadError);
                assert.equal(error.statusCode, 404);
                return true;
            },
        );

        assert.equal(calls.assetCreate, undefined);
        assert.equal(storageCalls.upload, undefined);
    });

    it("rejects a missing credential", async () => {
        const { db, calls } = createDb({ credential: null });
        const { storage, calls: storageCalls } = createStorage();

        await assert.rejects(
            uploadAsset(validInput, db, storage),
            (error: unknown) => {
                assert.ok(error instanceof AssetUploadError);
                assert.equal(error.statusCode, 404);
                return true;
            },
        );

        assert.equal(calls.assetCreate, undefined);
        assert.equal(storageCalls.upload, undefined);
    });

    it("preserves UPLOADING state when storage upload fails", async () => {
        const uploadError = new Error("Storage upload failed");

        const { db, calls: dbCalls } = createDb();
        const { storage, calls: storageCalls } = createStorage({
            uploadError,
        });

        await assert.rejects(
            uploadAsset(validInput, db, storage),
            uploadError,
        );

        const createArgs = dbCalls.assetCreate as {
            data: {
                status: AssetStatus;
                uploadLeaseToken: string;
                uploadLeaseExpiresAt: Date;
            };
        };

        assert.equal(createArgs.data.status, AssetStatus.UPLOADING);
        assert.ok(createArgs.data.uploadLeaseToken);
        assert.ok(createArgs.data.uploadLeaseExpiresAt);

        assert.equal(dbCalls.assetUpdateMany, undefined);
        assert.ok(storageCalls.upload);
        assert.equal(storageCalls.delete, undefined);
    });
});
