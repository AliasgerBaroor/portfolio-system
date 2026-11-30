import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AssetStatus, type PrismaClient } from "@prisma/client";

import {
    AssetNotFoundError,
    getAsset,
} from "./get-asset.service";

const applicationId = "app_test";
const environmentId = "env_test";
const assetId = "asset_test";

const readyAsset = {
    id: assetId,
    environmentId,
    originalFilename: "image.png",
    mimeType: "image/png",
    sizeBytes: 2048,
    checksum: "sha256-test",
    status: AssetStatus.READY,
    createdAt: new Date("2026-01-02T00:00:00.000Z"),
};

function createDb(options?: {
    application?: { id: string } | null;
    environment?: { id: string } | null;
    asset?: typeof readyAsset | null;
}) {
    const calls: { assetFindFirst?: unknown } = {};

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
            findFirst: async (args: unknown) => {
                calls.assetFindFirst = args;
                return options?.asset === undefined
                    ? readyAsset
                    : options.asset;
            },
        },
    } as unknown as PrismaClient;

    return { db, calls };
}

describe("Get asset service", () => {
    it("returns a READY asset with safe metadata", async () => {
        const { db, calls } = createDb();

        const result = await getAsset({
            applicationId,
            environmentId,
            assetId,
        }, db);

        assert.deepEqual(result, readyAsset);

        assert.deepEqual(calls.assetFindFirst, {
            where: {
                id: assetId,
                environmentId,
                status: AssetStatus.READY,
                deletedAt: null,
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

    it("rejects a missing or inactive application", async () => {
        const { db, calls } = createDb({ application: null });

        await assert.rejects(
            getAsset({ applicationId, environmentId, assetId }, db),
            (error: unknown) => {
                assert.ok(error instanceof AssetNotFoundError);
                assert.equal(
                    error.message,
                    "Application not found or inactive.",
                );
                return true;
            },
        );

        assert.equal(calls.assetFindFirst, undefined);
    });

    it("rejects a missing or inactive environment", async () => {
        const { db, calls } = createDb({ environment: null });

        await assert.rejects(
            getAsset({ applicationId, environmentId, assetId }, db),
            (error: unknown) => {
                assert.ok(error instanceof AssetNotFoundError);
                assert.equal(
                    error.message,
                    "Environment not found or inactive.",
                );
                return true;
            },
        );

        assert.equal(calls.assetFindFirst, undefined);
    });

    it("rejects a missing, non-READY, or deleted asset", async () => {
        const { db } = createDb({ asset: null });

        await assert.rejects(
            getAsset({ applicationId, environmentId, assetId }, db),
            (error: unknown) => {
                assert.ok(error instanceof AssetNotFoundError);
                assert.equal(error.message, "Asset not found.");
                return true;
            },
        );
    });
});
