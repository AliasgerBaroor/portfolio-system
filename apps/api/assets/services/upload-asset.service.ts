
import { createHash, randomUUID } from "node:crypto";
import {
    AssetStatus,
    type PrismaClient,
} from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { env } from "../../lib/env";

import {
    sanitizeFilename,
    validateAsset,
    type AssetCategory,
} from "../domain/asset.rules";

import {
    validateAssetContent,
    type SupportedAssetMimeType,
} from "../domain/asset-content.rules";

import { storageProvider } from "../storage/storage.factory";
import type { StorageProvider } from "../storage/storage.interface";

type UploadAssetInput = {
    applicationId: string;
    environmentId: string;
    category: AssetCategory;
    filename: string;
    mimeType: string;
    body: Uint8Array;
} & (
        | {
            userId: string;
            credentialId?: never;
        }
        | {
            credentialId: string;
            userId?: never;
        }
    );

const UPLOAD_LEASE_DURATION_MS = 10 * 60 * 1000;

export class AssetUploadError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 400 | 404,
    ) {
        super(message);
        this.name = "AssetUploadError";
    }
}

export async function uploadAsset(
    input: UploadAssetInput,
    db: PrismaClient = prisma,
    storage: StorageProvider = storageProvider,
) {
    const filename = sanitizeFilename(input.filename);

    const validation = validateAsset({
        category: input.category,
        filename: input.filename,
        mimeType: input.mimeType,
        sizeBytes: input.body.byteLength,
    });

    if (!validation.valid) {
        throw new AssetUploadError(
            validation.errors.join(" "),
            400,
        );
    }

    const contentValid = await validateAssetContent({
        category: input.category,
        mimeType: input.mimeType as SupportedAssetMimeType,
        body: input.body,
    });

    if (!contentValid) {
        throw new AssetUploadError(
            "File content does not match the declared file type.",
            400,
        );
    }

    const checksum = createHash("sha256")
        .update(input.body)
        .digest("hex");

    const storageKey = `${input.environmentId}/${randomUUID()}`;

    // Each upload attempt receives its own ownership token.
    const uploadLeaseToken = randomUUID();
    const uploadLeaseExpiresAt = new Date(
        Date.now() + UPLOAD_LEASE_DURATION_MS,
    );

    const asset = await db.$transaction(async (tx) => {
        const application = await tx.application.findFirst({
            where: {
                id: input.applicationId,
                status: "ACTIVE",
                deletedAt: null,
            },
            select: { id: true },
        });

        if (!application) {
            throw new AssetUploadError(
                "Application not found or inactive.",
                404,
            );
        }

        const environment = await tx.applicationEnvironment.findFirst({
            where: {
                id: input.environmentId,
                applicationId: input.applicationId,
                status: "ACTIVE",
                deletedAt: null,
            },
            select: { id: true },
        });

        if (!environment) {
            throw new AssetUploadError(
                "Environment not found or inactive.",
                404,
            );
        }

        if (input.credentialId) {
            const credential = await tx.applicationCredential.findFirst({
                where: {
                    id: input.credentialId,
                    environmentId: input.environmentId,
                    revokedAt: null,
                },
                select: { id: true },
            });

            if (!credential) {
                throw new AssetUploadError(
                    "Application credential is unavailable.",
                    404,
                );
            }
        }

        return tx.asset.create({
            data: {
                environmentId: input.environmentId,
                storageProvider: env.ASSET_STORAGE_PROVIDER,
                storageBucket: env.SUPABASE_STORAGE_BUCKET,
                storageKey,
                originalFilename: filename,
                mimeType: input.mimeType,
                sizeBytes: input.body.byteLength,
                checksum,
                status: AssetStatus.UPLOADING,
                uploadLeaseToken,
                uploadLeaseExpiresAt,
                createdByUserId: input.userId ?? null,
                createdByCredentialId: input.credentialId ?? null,
            },
            select: {
                id: true,
                environmentId: true,
                originalFilename: true,
                mimeType: true,
                sizeBytes: true,
                checksum: true,
                status: true,
                createdAt: true,
            },
        });
    });

    // Upload to storage.
    // Only storage upload failures enter the cleanup path.
    try {
        await storage.upload({
            storageKey,
            body: input.body,
            contentType: input.mimeType,
        });
    } catch (error) {
        // The storage operation may have succeeded even if the
        // client received an error. Preserve the UPLOADING record
        // for reconciliation instead of deleting immediately.
        console.error("Asset upload outcome is uncertain:", {
            assetId: asset.id,
            storageKey,
            error,
        });

        throw error;
    }

    // Complete the database transition separately.
    const completion = await db.asset.updateMany({
        where: {
            id: asset.id,
            status: AssetStatus.UPLOADING,
            uploadLeaseToken,
        },
        data: {
            status: AssetStatus.READY,
            uploadLeaseToken: null,
            uploadLeaseExpiresAt: null,
        },
    });

    if (completion.count !== 1) {
        throw new Error(
            "Upload lease ownership was lost before completion.",
        );
    }

    return {
        ...asset,
        status: AssetStatus.READY,
    };
}
