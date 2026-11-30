
import { randomUUID } from "node:crypto";
import { AssetStatus, type PrismaClient } from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { storageProvider } from "../storage/storage.factory";
import type { StorageProvider } from "../storage/storage.interface";

const DEFAULT_BATCH_SIZE = 20;
const MAX_BATCH_SIZE = 100;

const UPLOAD_LEASE_DURATION_MS = 10 * 60 * 1000;
const RECOVERY_GRACE_PERIOD_MS = 10 * 60 * 1000;
const RECOVERY_LEASE_DURATION_MS = 5 * 60 * 1000;

interface ReconcileStaleAssetUploadsInput {
    batchSize?: number;
}

export async function reconcileStaleAssetUploads(
    input: ReconcileStaleAssetUploadsInput = {},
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

    // A normal upload gets 10 minutes. We wait an additional
    // 10 minutes before treating its lease as stale.
    const staleLeaseBefore = new Date(
        now.getTime() - RECOVERY_GRACE_PERIOD_MS,
    );

    // Handles records with missing lease information.
    const staleCreatedBefore = new Date(
        now.getTime() -
        UPLOAD_LEASE_DURATION_MS -
        RECOVERY_GRACE_PERIOD_MS,
    );

    const staleUploadConditions = [
        {
            uploadLeaseExpiresAt: {
                lte: staleLeaseBefore,
            },
        },
        {
            uploadLeaseToken: null,
            createdAt: {
                lte: staleCreatedBefore,
            },
        },
        {
            uploadLeaseExpiresAt: null,
            createdAt: {
                lte: staleCreatedBefore,
            },
        },
    ];

    const candidates = await db.asset.findMany({
        where: {
            status: AssetStatus.UPLOADING,
            OR: staleUploadConditions,
        },
        select: {
            id: true,
            storageKey: true,
            uploadLeaseToken: true,
            uploadLeaseExpiresAt: true,
        },
        orderBy: {
            createdAt: "asc",
        },
        take: batchSize,
    });

    let claimed = 0;
    let markedFailed = 0;
    let recoveryErrors = 0;
    let ownershipLost = 0;

    for (const asset of candidates) {
        const recoveryLeaseToken = randomUUID();

        const recoveryLeaseExpiresAt = new Date(
            Date.now() + RECOVERY_LEASE_DURATION_MS,
        );

        // Atomically claim the stale upload. Matching the original
        // lease values prevents claiming a record that has changed.
        const claim = await db.asset.updateMany({
            where: {
                id: asset.id,
                status: AssetStatus.UPLOADING,
                uploadLeaseToken: asset.uploadLeaseToken,
                uploadLeaseExpiresAt: asset.uploadLeaseExpiresAt,
                OR: staleUploadConditions,
            },
            data: {
                uploadLeaseToken: recoveryLeaseToken,
                uploadLeaseExpiresAt: recoveryLeaseExpiresAt,
            },
        });

        if (claim.count !== 1) {
            continue;
        }

        claimed++;

        try {
            // Idempotent: safe to retry if the object is already absent.
            await storage.delete({
                storageKey: asset.storageKey,
            });

            // Only the current recovery lease owner can mark this
            // asset as failed.
            const completion = await db.asset.updateMany({
                where: {
                    id: asset.id,
                    status: AssetStatus.UPLOADING,
                    uploadLeaseToken: recoveryLeaseToken,
                },
                data: {
                    status: AssetStatus.FAILED,
                    uploadLeaseToken: null,
                    uploadLeaseExpiresAt: null,
                },
            });

            if (completion.count !== 1) {
                ownershipLost++;
                continue;
            }

            markedFailed++;
        } catch (error) {
            recoveryErrors++;

            console.error("Stale asset upload recovery failed:", {
                assetId: asset.id,
                storageKey: asset.storageKey,
                error,
            });

            // Keep the recovery lease. After it expires and the
            // grace period passes, a later run can retry.
        }
    }

    return {
        scanned: candidates.length,
        claimed,
        markedFailed,
        recoveryErrors,
        ownershipLost,
    };
}
