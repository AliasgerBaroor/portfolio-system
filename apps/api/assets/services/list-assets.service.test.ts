import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AssetStatus, type PrismaClient } from "@prisma/client";

import {
    AssetListingError,
    listAssets,
} from "./list-assets.service";

const applicationId = "app_test";
const environmentId = "env_test";

const readyAssets = [
    {
        id: "asset_2",
        environmentId,
        originalFilename: "second.png",
        mimeType: "image/png",
        sizeBytes: 2048,
        checksum: null,
        status: AssetStatus.READY,
        createdAt: new Date("2026-01-02T00:00:00.000Z"),
    },
];

function createDb(options?: {
    application?: { id: string } | null;
    environment?: { id: string } | null;
    assets?: typeof readyAssets;
    total?: number;
}) {
    const calls: { assetFindMany?: unknown } = {};

    const db = {
        application: {
            findFirst: async () => options?.application === undefined
                ? { id: applicationId }
                : options.application,
        },
        applicationEnvironment: {
            findFirst: async () => options?.environment === undefined
                ? { id: environmentId }
                : options.environment,
        },
        asset: {
            findMany: async (args: unknown) => {
                calls.assetFindMany = args;
                return options?.assets ?? readyAssets;
            },
            count: async () => options?.total ?? 21,
        },
        $transaction: async (operations: Promise<unknown>[]) =>
            Promise.all(operations),
    } as unknown as PrismaClient;

    return { db, calls };
}

describe("List assets service", () => {
    it("returns READY assets with pagination metadata", async () => {
        const { db, calls } = createDb();

        const result = await listAssets(
            applicationId,
            environmentId,
            { page: 2, limit: 20 },
            db,
        );

        assert.deepEqual(result.assets, readyAssets);
        assert.deepEqual(result.pagination, {
            page: 2,
            limit: 20,
            total: 21,
            totalPages: 2,
            hasNextPage: false,
            hasPreviousPage: true,
        });

        assert.deepEqual(calls.assetFindMany, {
            where: {
                environmentId,
                status: AssetStatus.READY,
                deletedAt: null,
            },
            orderBy: [
                { createdAt: "desc" },
                { id: "desc" },
            ],
            skip: 20,
            take: 20,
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

    it("returns empty results with zero total pages", async () => {
        const { db } = createDb({ assets: [], total: 0 });

        const result = await listAssets(
            applicationId,
            environmentId,
            { page: 1, limit: 20 },
            db,
        );

        assert.deepEqual(result.assets, []);
        assert.equal(result.pagination.total, 0);
        assert.equal(result.pagination.totalPages, 0);
        assert.equal(result.pagination.hasNextPage, false);
        assert.equal(result.pagination.hasPreviousPage, false);
    });

    it("rejects a missing or inactive application", async () => {
        const { db } = createDb({ application: null });

        await assert.rejects(
            listAssets(applicationId, environmentId, {
                page: 1,
                limit: 20,
            }, db),
            (error: unknown) => {
                assert.ok(error instanceof AssetListingError);
                assert.equal(error.statusCode, 404);
                assert.equal(
                    error.message,
                    "Application not found or inactive.",
                );
                return true;
            },
        );
    });

    it("rejects a missing or inactive environment", async () => {
        const { db } = createDb({ environment: null });

        await assert.rejects(
            listAssets(applicationId, environmentId, {
                page: 1,
                limit: 20,
            }, db),
            (error: unknown) => {
                assert.ok(error instanceof AssetListingError);
                assert.equal(error.statusCode, 404);
                assert.equal(
                    error.message,
                    "Environment not found or inactive.",
                );
                return true;
            },
        );
    });
});