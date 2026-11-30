
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ContentFieldType } from "@prisma/client";

import { CreateContentModelSchema } from "./create-content-model.validator";

const baseModel = {
    name: "Test Model",
    slug: "test-model",
};

function createField(overrides: Record<string, unknown> = {}) {
    return {
        name: "Test Field",
        key: "test_field",
        type: ContentFieldType.TEXT,
        isRequired: false,
        isUnique: false,
        isArray: false,
        sortOrder: 0,
        children: [],
        ...overrides,
    };
}

describe("Create Content Model ARRAY uniqueness validation", () => {
    it("accepts a unique field outside an ARRAY", () => {
        const result = CreateContentModelSchema.safeParse({
            ...baseModel,
            fields: [
                createField({
                    key: "email",
                    type: ContentFieldType.EMAIL,
                    isUnique: true,
                }),
            ],
        });

        assert.equal(result.success, true);
    });

    it("rejects a unique ARRAY container", () => {
        const result = CreateContentModelSchema.safeParse({
            ...baseModel,
            fields: [
                createField({
                    key: "items",
                    type: ContentFieldType.ARRAY,
                    isUnique: true,
                    children: [
                        createField({ key: "name" }),
                    ],
                }),
            ],
        });

        assert.equal(result.success, false);
    });

    it("rejects a unique field directly inside an ARRAY", () => {
        const result = CreateContentModelSchema.safeParse({
            ...baseModel,
            fields: [
                createField({
                    key: "items",
                    type: ContentFieldType.ARRAY,
                    children: [
                        createField({
                            key: "code",
                            isUnique: true,
                        }),
                    ],
                }),
            ],
        });

        assert.equal(result.success, false);
    });

    it("rejects a unique field nested inside an OBJECT within an ARRAY", () => {
        const result = CreateContentModelSchema.safeParse({
            ...baseModel,
            fields: [
                createField({
                    key: "items",
                    type: ContentFieldType.ARRAY,
                    children: [
                        createField({
                            key: "details",
                            type: ContentFieldType.OBJECT,
                            children: [
                                createField({
                                    key: "code",
                                    isUnique: true,
                                }),
                            ],
                        }),
                    ],
                }),
            ],
        });

        assert.equal(result.success, false);
    });
});
