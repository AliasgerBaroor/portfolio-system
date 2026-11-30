
import { env } from "../../lib/env";
import { prisma } from "../../lib/prisma";

import { storageProvider } from "../storage/storage.factory";
import type { StorageProvider } from "../storage/storage.interface";
import {
    AssetStatus,
    type PrismaClient,
} from "@prisma/client";

const DEFAULT_BATCH_SIZE = 100;
const MAX_BATCH_SIZE = 500;

const ORPHAN_GRACE_PERIOD_MS = 60 * 60 * 1000;

interface ReconcileOrphanStorageObjectsInput {
    batchSize?: number;
}


interface ListedStorageObject {
    storageKey: string;
    createdAt: Date | null;
}

async function* listStorageObjectsRecursively(
    storage: StorageProvider,
    prefix: string,
    batchSize: number,
): AsyncGenerator<ListedStorageObject> {
    const folders: string[] = [];
    const files: ListedStorageObject[] = [];
    let offset = 0;

    // Complete pagination for this prefix before yielding files.
    // Deleting files while fetching later offset pages can shift
    // the listing and cause objects to be skipped.
    while (true) {
        const entries = await storage.list({
            prefix,
            limit: batchSize,
            offset,
        });

        for (const entry of entries) {
            if (entry.isFolder) {
                folders.push(entry.storageKey);
                continue;
            }

            files.push({
                storageKey: entry.storageKey,
                createdAt: entry.createdAt,
            });
        }

        if (entries.length < batchSize) {
            break;
        }

        offset += batchSize;
    }

    for (const file of files) {
        yield file;
    }

    for (const folder of folders) {
        yield* listStorageObjectsRecursively(
            storage,
            folder,
            batchSize,
        );
    }
}


export async function reconcileOrphanStorageObjects(
    input: ReconcileOrphanStorageObjectsInput = {},
    db: PrismaClient = prisma,
    storage: StorageProvider = storageProvider,
) {
    const requestedBatchSize = input.batchSize ?? DEFAULT_BATCH_SIZE;

    const batchSize = Number.isFinite(requestedBatchSize)
        ? Math.max(
            1,
            Math.min(Math.trunc(requestedBatchSize), MAX_BATCH_SIZE),
        )
        : DEFAULT_BATCH_SIZE;

    const now = new Date();

    const orphanCutoff = new Date(
        now.getTime() - ORPHAN_GRACE_PERIOD_MS,
    );


    let scanned = 0;
    let skippedUnknownTimestamp = 0;
    let skippedRecent = 0;
    let matchedAssets = 0;
    let deleted = 0;
    let deletionErrors = 0;

    for await (const object of listStorageObjectsRecursively(
        storage,
        "",
        batchSize,
    )) {
        scanned++;
        // Unknown timestamps are never safe deletion candidates.
        if (!object.createdAt) {
            skippedUnknownTimestamp++;
            continue;
        }

        // Give recent objects time to finish their upload lifecycle.
        if (object.createdAt > orphanCutoff) {
            skippedRecent++;
            continue;
        }

        const identity = {
            storageProvider: env.ASSET_STORAGE_PROVIDER,
            storageBucket: env.SUPABASE_STORAGE_BUCKET,
            storageKey: object.storageKey,
        };

        // First check: does any asset record own this object?
        const existingAsset = await db.asset.findFirst({
            where: {
                ...identity,
                status: {
                    in: [
                        AssetStatus.UPLOADING,
                        AssetStatus.READY,
                        AssetStatus.DELETING,
                    ],
                },
            },
            select: {
                id: true,
            },
        });

        if (existingAsset) {
            matchedAssets++;
            continue;
        }

        // Second check immediately before deletion.
        const recheckedAsset = await db.asset.findFirst({
            where: {
                ...identity,
                status: {
                    in: [
                        AssetStatus.UPLOADING,
                        AssetStatus.READY,
                        AssetStatus.DELETING,
                    ],
                },
            },
            select: {
                id: true,
            },
        });

        if (recheckedAsset) {
            matchedAssets++;
            continue;
        }

        try {
            await storage.delete({
                storageKey: object.storageKey,
            });

            deleted++;
        } catch (error) {
            deletionErrors++;

            console.error("Orphan storage object deletion failed:", {
                storageKey: object.storageKey,
                error,
            });
        }
    }

    return {
        scanned,
        skippedUnknownTimestamp,
        skippedRecent,
        matchedAssets,
        deleted,
        deletionErrors,
    };
}
