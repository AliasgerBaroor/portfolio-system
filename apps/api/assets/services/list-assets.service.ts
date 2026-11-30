import { AssetStatus } from "@prisma/client";

import { prisma } from "../../lib/prisma";
import type { PrismaClient } from "@prisma/client";

import type { ListAssetsInput } from "../validators/list-assets.validator";

export class AssetListingError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 404 | 400,
    ) {
        super(message);
        this.name = "AssetListingError";
    }
}

export async function listAssets(
    applicationId: string,
    environmentId: string,
    input: ListAssetsInput,
    db: PrismaClient = prisma,
) {
    const application = await db.application.findFirst({
        where: {
            id: applicationId,
            status: "ACTIVE",
            deletedAt: null,
        },
        select: { id: true },
    });

    if (!application) {
        throw new AssetListingError(
            "Application not found or inactive.",
            404,
        );
    }

    const environment = await db.applicationEnvironment.findFirst({
        where: {
            id: environmentId,
            applicationId,
            status: "ACTIVE",
            deletedAt: null,
        },
        select: { id: true },
    });

    if (!environment) {
        throw new AssetListingError(
            "Environment not found or inactive.",
            404,
        );
    }

    const where = {
        environmentId,
        status: AssetStatus.READY,
        deletedAt: null,
    };

    const skip = (input.page - 1) * input.limit;

    const [assets, total] = await db.$transaction([
        db.asset.findMany({
            where,
            orderBy: [
                { createdAt: "desc" },
                { id: "desc" },
            ],
            skip,
            take: input.limit,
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
        }),

        db.asset.count({ where }),
    ]);

    return {
        assets,
        pagination: {
            page: input.page,
            limit: input.limit,
            total,
            totalPages: Math.ceil(total / input.limit),
            hasNextPage: skip + assets.length < total,
            hasPreviousPage: input.page > 1,
        },
    };
}
