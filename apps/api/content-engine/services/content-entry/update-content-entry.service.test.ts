import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
    ContentEntryStatus,
    ContentFieldType,
    ContentVersionStatus,
    type PrismaClient,
} from "@prisma/client";

import {
    updateContentEntry,
} from "./update-content-entry.service";

describe("updateContentEntry version lifecycle", () => {
    it("creates a new draft without superseding the published version", async () => {
        const versionUpdateManyCalls: unknown[] = [];
        const versionCreateCalls: unknown[] = [];
        const entryUpdateCalls: unknown[] = [];

        const publishedSnapshot = { title: "Published title" };
        const newSnapshot = { title: "Updated title" };

        const tx = {
            application: {
                findFirst: async () => ({ id: "app-1" }),
            },
            applicationEnvironment: {
                findFirst: async () => ({ id: "env-1" }),
            },
            contentModel: {
                findFirst: async () => ({
                    id: "model-1",
                    schemaVersion: 1,
                }),
            },
            $queryRaw: async () => [{ id: "entry-1" }],
            contentEntry: {
                findFirst: async () => ({
                    id: "entry-1",
                    status: ContentEntryStatus.DRAFT,
                    externalId: null,
                    slug: null,
                    currentDraftVersion: {
                        id: "version-1",
                        snapshot: publishedSnapshot,
                        status: ContentVersionStatus.PUBLISHED,
                    },
                    publishedVersion: {
                        snapshot: publishedSnapshot,
                    },
                }),
                update: async (args: unknown) => {
                    entryUpdateCalls.push(args);
                    return {
                        id: "entry-1",
                        currentDraftVersionId: "version-2",
                        publishedVersionId: "version-1",
                    };
                },
            },
            contentField: {
                findMany: async () => [{
                    id: "field-1",
                    parentId: null,
                    key: "title",
                    type: ContentFieldType.TEXT,
                    isRequired: true,
                    isUnique: false,
                    isArray: false,
                    defaultValue: null,
                }],
            },
            contentEntryUniqueValue: {
                deleteMany: async () => ({ count: 0 }),
                createMany: async () => ({ count: 0 }),
            },
            contentVersion: {
                aggregate: async () => ({
                    _max: { version: 1 },
                }),
                updateMany: async (args: unknown) => {
                    versionUpdateManyCalls.push(args);
                    return { count: 1 };
                },
                create: async (args: {
                    data: {
                        id?: string;
                        version: number;
                        snapshot: unknown;
                        status: ContentVersionStatus;
                    };
                }) => {
                    versionCreateCalls.push(args);
                    return {
                        id: "version-2",
                        version: args.data.version,
                        snapshot: args.data.snapshot,
                        status: args.data.status,
                    };
                },
            },
        };

        const db = {
            $transaction: async (
                callback: (transaction: typeof tx) => Promise<unknown>,
            ) => callback(tx),
        } as unknown as PrismaClient;

        const result = await updateContentEntry(
            "app-1",
            "env-1",
            "model-1",
            "entry-1",
            { data: newSnapshot },
            db,
        );

        assert.equal(versionUpdateManyCalls.length, 0);

        assert.equal(versionCreateCalls.length, 1);
        const createdVersion = versionCreateCalls[0] as {
            data: {
                version: number;
                snapshot: unknown;
                status: ContentVersionStatus;
            };
        };

        assert.equal(createdVersion.data.version, 2);
        assert.deepEqual(createdVersion.data.snapshot, newSnapshot);
        assert.equal(
            createdVersion.data.status,
            ContentVersionStatus.DRAFT,
        );

        assert.deepEqual(result, {
            id: "entry-1",
            currentDraftVersionId: "version-2",
            publishedVersionId: "version-1",
        });
    });

    it("supersedes the existing draft before creating a new draft", async () => {
        const versionUpdateManyCalls: unknown[] = [];
        const versionCreateCalls: unknown[] = [];

        const tx = {
            application: {
                findFirst: async () => ({ id: "app-1" }),
            },
            applicationEnvironment: {
                findFirst: async () => ({ id: "env-1" }),
            },
            contentModel: {
                findFirst: async () => ({
                    id: "model-1",
                    schemaVersion: 1,
                }),
            },
            $queryRaw: async () => [{ id: "entry-1" }],
            contentEntry: {
                findFirst: async () => ({
                    id: "entry-1",
                    status: ContentEntryStatus.DRAFT,
                    externalId: null,
                    slug: null,
                    currentDraftVersion: {
                        id: "version-2",
                        snapshot: { title: "Previous draft" },
                        status: ContentVersionStatus.DRAFT,
                    },
                    publishedVersion: null,
                }),
                update: async () => ({
                    id: "entry-1",
                    currentDraftVersionId: "version-3",
                    publishedVersionId: null,
                }),
            },
            contentField: {
                findMany: async () => [{
                    id: "field-1",
                    parentId: null,
                    key: "title",
                    type: ContentFieldType.TEXT,
                    isRequired: true,
                    isUnique: false,
                    isArray: false,
                    defaultValue: null,
                }],
            },
            contentEntryUniqueValue: {
                deleteMany: async () => ({ count: 0 }),
                createMany: async () => ({ count: 0 }),
            },
            contentVersion: {
                aggregate: async () => ({
                    _max: { version: 2 },
                }),
                updateMany: async (args: unknown) => {
                    versionUpdateManyCalls.push(args);
                    return { count: 1 };
                },
                create: async (args: {
                    data: {
                        version: number;
                        snapshot: unknown;
                        status: ContentVersionStatus;
                    };
                }) => {
                    versionCreateCalls.push(args);
                    return {
                        id: "version-3",
                        version: args.data.version,
                        snapshot: args.data.snapshot,
                        status: args.data.status,
                    };
                },
            },
        };

        const db = {
            $transaction: async (
                callback: (transaction: typeof tx) => Promise<unknown>,
            ) => callback(tx),
        } as unknown as PrismaClient;

        const result = await updateContentEntry(
            "app-1",
            "env-1",
            "model-1",
            "entry-1",
            { data: { title: "New draft" } },
            db,
        );

        assert.equal(versionUpdateManyCalls.length, 1);

        assert.deepEqual(versionUpdateManyCalls[0], {
            where: {
                id: "version-2",
                entryId: "entry-1",
                status: ContentVersionStatus.DRAFT,
            },
            data: {
                status: ContentVersionStatus.SUPERSEDED,
            },
        });

        assert.equal(versionCreateCalls.length, 1);

        const createdVersion = versionCreateCalls[0] as {
            data: {
                version: number;
                snapshot: unknown;
                status: ContentVersionStatus;
            };
        };

        assert.equal(createdVersion.data.version, 3);
        assert.deepEqual(createdVersion.data.snapshot, {
            title: "New draft",
        });
        assert.equal(
            createdVersion.data.status,
            ContentVersionStatus.DRAFT,
        );

        assert.deepEqual(result, {
            id: "entry-1",
            currentDraftVersionId: "version-3",
            publishedVersionId: null,
        });
    });
});