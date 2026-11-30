
import { randomUUID } from "node:crypto";

import { prisma } from "../../lib/prisma";
import { storageProvider } from "../storage/storage.factory";
import { AssetStatus, type PrismaClient } from "@prisma/client";
import type { StorageProvider } from "../storage/storage.interface";

const DEFAULT_BATCH_SIZE = 20;
const DELETION_LEASE_MS = 5 * 60 * 1000;

interface ReconcileAssetDeletionsInput {
    batchSize?: number;
}

export async function reconcileAssetDeletions(
    input: ReconcileAssetDeletionsInput = {},
    db: PrismaClient = prisma,
    storage: StorageProvider = storageProvider,
) {
    const requestedBatchSize = input.batchSize ?? DEFAULT_BATCH_SIZE;

    const batchSize = Number.isFinite(requestedBatchSize)
        ? Math.max(
            1,
            Math.min(Math.trunc(requestedBatchSize), 100),
        )
        : DEFAULT_BATCH_SIZE;

    const now = new Date();

    const candidates = await db.asset.findMany({
        where: {
            status: AssetStatus.DELETING,
            deletedAt: null,
            OR: [
                { deletionLeaseToken: null },
                { deletionLeaseExpiresAt: null },
                { deletionLeaseExpiresAt: { lte: now } },
            ],
        },
        select: {
            id: true,
            storageKey: true,
        },
        orderBy: [
            { createdAt: "asc" },
            { id: "asc" },
        ],
        take: batchSize,
    });

    let claimed = 0;
    let completed = 0;
    let failed = 0;
    let ownershipLost = 0;

    for (const asset of candidates) {
        const deletionLeaseToken = randomUUID();
        const leaseExpiresAt = new Date(
            Date.now() + DELETION_LEASE_MS,
        );

        const claim = await db.asset.updateMany({
            where: {
                id: asset.id,
                status: AssetStatus.DELETING,
                deletedAt: null,
                OR: [
                    { deletionLeaseToken: null },
                    { deletionLeaseExpiresAt: null },
                    { deletionLeaseExpiresAt: { lte: new Date() } },
                ],
            },
            data: {
                deletionLeaseToken,
                deletionLeaseExpiresAt: leaseExpiresAt,
            },
        });

        if (claim.count === 0) {
            continue;
        }

        claimed++;

        try {
            await storage.delete({
                storageKey: asset.storageKey,
            });

            const completion = await db.asset.updateMany({
                where: {
                    id: asset.id,
                    status: AssetStatus.DELETING,
                    deletedAt: null,
                    deletionLeaseToken,
                    deletionLeaseExpiresAt: {
                        gt: new Date(),
                    },
                },
                data: {
                    status: AssetStatus.DELETED,
                    deletedAt: new Date(),
                    deletionLeaseToken: null,
                    deletionLeaseExpiresAt: null,
                },
            });

            if (completion.count === 0) {
                ownershipLost++;
                continue;
            }

            completed++;
        } catch (error) {
            failed++;

            console.error("Asset deletion reconciliation failed:", {
                assetId: asset.id,
                error,
            });
        }
    }

    return {
        scanned: candidates.length,
        claimed,
        completed,
        failed,
        ownershipLost,
    };
}
