
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { SupabaseStorageAdapter } from "./supabase-storage.adapter";

function createMockSupabaseClient(options?: {
    uploadError?: Error;
    downloadError?: Error;
    deleteError?: Error;
    signedUrlError?: Error;
    signedUrl?: string;
    downloadBytes?: Uint8Array;
    listError?: Error;
    listData?: Array<{
        name: string;
        id: string | null;
        created_at: string | null;
    }>;
}) {
    const calls = {
        bucket: "",
        upload: [] as unknown[],
        download: [] as string[],
        delete: [] as string[],
        signedUrl: [] as unknown[],
        list: [] as unknown[],
    };

    const client = {
        storage: {
            from(bucket: string) {
                calls.bucket = bucket;

                return {
                    async upload(...args: unknown[]) {
                        calls.upload.push(args);
                        return { error: options?.uploadError ?? null };
                    },

                    async download(storageKey: string) {
                        calls.download.push(storageKey);

                        if (options?.downloadError) {
                            return {
                                data: null,
                                error: options.downloadError,
                            };
                        }

                        const bytes = options?.downloadBytes ?? new Uint8Array([1, 2, 3]);

                        return {
                            data: new Blob([Uint8Array.from(bytes).buffer]),
                            error: null,
                        };
                    },

                    async remove(storageKeys: string[]) {
                        calls.delete.push(...storageKeys);
                        return { error: options?.deleteError ?? null };
                    },

                    async createSignedUrl(
                        ...args: unknown[]
                    ) {
                        calls.signedUrl.push(args);

                        if (options?.signedUrlError) {
                            return {
                                data: null,
                                error: options.signedUrlError,
                            };
                        }

                        return {
                            data: {
                                signedUrl:
                                    options?.signedUrl ??
                                    "https://storage.example.com/signed/file",
                            },
                            error: null,
                        };
                    },

                    async list(prefix: string, listOptions: unknown) {
                        calls.list.push({ prefix, options: listOptions });

                        return {
                            data: options?.listData ?? [],
                            error: options?.listError ?? null,
                        };
                    },
                };
            },
        },
    };

    return {
        client,
        calls,
    };
}

describe("Supabase storage adapter", () => {
    it("uploads an object with its content type and upsert disabled", async () => {
        const { client, calls } = createMockSupabaseClient();

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        await adapter.upload({
            storageKey: "environment/file.png",
            body: new Uint8Array([1, 2, 3]),
            contentType: "image/png",
        });

        assert.equal(calls.bucket, "private-assets");
        assert.equal(calls.upload.length, 1);

        const [storageKey, body, options] = calls.upload[0] as [
            string,
            Buffer,
            { contentType: string; upsert: boolean },
        ];

        assert.equal(storageKey, "environment/file.png");
        assert.deepEqual([...body], [1, 2, 3]);
        assert.deepEqual(options, {
            contentType: "image/png",
            upsert: false,
        });
    });

    it("downloads an object as Uint8Array", async () => {
        const expectedBytes = new Uint8Array([10, 20, 30]);
        const { client, calls } = createMockSupabaseClient({
            downloadBytes: expectedBytes,
        });

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        const result = await adapter.download({
            storageKey: "environment/file.png",
        });

        assert.equal(calls.bucket, "private-assets");
        assert.deepEqual(calls.download, ["environment/file.png"]);
        assert.ok(result instanceof Uint8Array);
        assert.deepEqual([...result], [10, 20, 30]);
    });

    it("deletes the requested storage object", async () => {
        const { client, calls } = createMockSupabaseClient();

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        await adapter.delete({
            storageKey: "environment/file.png",
        });

        assert.equal(calls.bucket, "private-assets");
        assert.deepEqual(calls.delete, ["environment/file.png"]);
    });

    it("generates a signed URL with the requested expiry and filename", async () => {
        const expectedUrl = "https://storage.example.com/signed/report.pdf";

        const { client, calls } = createMockSupabaseClient({
            signedUrl: expectedUrl,
        });

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        const result = await adapter.getSignedUrl({
            storageKey: "environment/report.pdf",
            expiresInSeconds: 60,
            downloadFilename: "original-report.pdf",
        });

        assert.equal(result, expectedUrl);
        assert.equal(calls.bucket, "private-assets");

        assert.deepEqual(calls.signedUrl, [
            [
                "environment/report.pdf",
                60,
                { download: "original-report.pdf" },
            ],
        ]);
    });

    it("forces download when no filename is supplied", async () => {
        const { client, calls } = createMockSupabaseClient();

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        await adapter.getSignedUrl({
            storageKey: "environment/file.png",
            expiresInSeconds: 60,
        });

        assert.deepEqual(calls.signedUrl, [
            [
                "environment/file.png",
                60,
                { download: true },
            ],
        ]);
    });

    it("rejects invalid signed URL expiry values", async () => {
        const invalidValues = [0, -1, 1.5, NaN, Infinity];

        for (const expiresInSeconds of invalidValues) {
            const { client, calls } = createMockSupabaseClient();

            const adapter = new SupabaseStorageAdapter(
                client as never,
                "private-assets",
            );

            await assert.rejects(
                () =>
                    adapter.getSignedUrl({
                        storageKey: "environment/file.png",
                        expiresInSeconds,
                    }),
                /Signed URL expiry must be a positive integer/,
            );

            assert.equal(calls.signedUrl.length, 0);
        }
    });

    it("propagates Supabase upload errors", async () => {
        const error = new Error("Upload failed");

        const { client } = createMockSupabaseClient({
            uploadError: error,
        });

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        await assert.rejects(
            () =>
                adapter.upload({
                    storageKey: "environment/file.png",
                    body: new Uint8Array([1]),
                    contentType: "image/png",
                }),
            (received) => received === error,
        );
    });

    it("propagates Supabase download errors", async () => {
        const error = new Error("Download failed");

        const { client } = createMockSupabaseClient({
            downloadError: error,
        });

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        await assert.rejects(
            () =>
                adapter.download({
                    storageKey: "environment/file.png",
                }),
            (received) => received === error,
        );
    });

    it("propagates Supabase delete errors", async () => {
        const error = new Error("Delete failed");

        const { client } = createMockSupabaseClient({
            deleteError: error,
        });

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        await assert.rejects(
            () =>
                adapter.delete({
                    storageKey: "environment/file.png",
                }),
            (received) => received === error,
        );
    });

    it("propagates Supabase signed URL errors", async () => {
        const error = new Error("Signed URL failed");

        const { client } = createMockSupabaseClient({
            signedUrlError: error,
        });

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        await assert.rejects(
            () =>
                adapter.getSignedUrl({
                    storageKey: "environment/file.png",
                    expiresInSeconds: 60,
                }),
            (received) => received === error,
        );
    });


    it("lists files and folders with their complete storage keys", async () => {
        const { client, calls } = createMockSupabaseClient({
            listData: [
                {
                    name: "file.png",
                    id: "file-id",
                    created_at: "2026-11-21T10:00:00.000Z",
                },
                {
                    name: "nested-folder",
                    id: null,
                    created_at: null,
                },
            ],
        });

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        const result = await adapter.list({
            prefix: "environment",
            limit: 20,
            offset: 0,
        });

        assert.equal(calls.bucket, "private-assets");

        assert.deepEqual(calls.list, [
            {
                prefix: "environment",
                options: {
                    limit: 20,
                    offset: 0,
                    sortBy: {
                        column: "name",
                        order: "asc",
                    },
                },
            },
        ]);

        assert.deepEqual(result, [
            {
                storageKey: "environment/file.png",
                createdAt: new Date("2026-11-21T10:00:00.000Z"),
                isFolder: false,
            },
            {
                storageKey: "environment/nested-folder",
                createdAt: null,
                isFolder: true,
            },
        ]);
    });

    it("lists objects from the bucket root without a leading slash", async () => {
        const { client } = createMockSupabaseClient({
            listData: [
                {
                    name: "environment",
                    id: null,
                    created_at: null,
                },
            ],
        });

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        const result = await adapter.list({
            prefix: "",
            limit: 20,
            offset: 0,
        });

        assert.equal(result[0]?.storageKey, "environment");
        assert.equal(result[0]?.isFolder, true);
    });

    it("propagates Supabase listing errors", async () => {
        const error = new Error("Storage listing failed");

        const { client } = createMockSupabaseClient({
            listError: error,
        });

        const adapter = new SupabaseStorageAdapter(
            client as never,
            "private-assets",
        );

        await assert.rejects(
            () =>
                adapter.list({
                    prefix: "environment",
                    limit: 20,
                    offset: 0,
                }),
            (received) => received === error,
        );
    });

    it("rejects invalid listing pagination values", async () => {
        const invalidInputs = [
            { limit: 0, offset: 0 },
            { limit: -1, offset: 0 },
            { limit: 1.5, offset: 0 },
            { limit: 20, offset: -1 },
            { limit: 20, offset: 1.5 },
        ];

        for (const input of invalidInputs) {
            const { client, calls } = createMockSupabaseClient();

            const adapter = new SupabaseStorageAdapter(
                client as never,
                "private-assets",
            );

            await assert.rejects(
                () =>
                    adapter.list({
                        prefix: "environment",
                        ...input,
                    }),
                /Invalid storage listing pagination/,
            );

            assert.equal(calls.list.length, 0);
        }
    });

});
