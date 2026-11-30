
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ContentFieldType } from "@prisma/client";

import { validateContentFieldHierarchy } from "./content-model.rules";

import type { CreateContentModelInput } from "../../validators/content-model/create-content-model.validator";

type ContentField = CreateContentModelInput["fields"][number];

function createField(
    overrides: Partial<ContentField> = {},
): ContentField {
    return {
        name: "Test field",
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

describe("Content Model hierarchy validation", () => {
    it("accepts a unique field outside an ARRAY", () => {
        assert.doesNotThrow(() => {
            validateContentFieldHierarchy([
                createField({
                    key: "email",
                    isUnique: true,
                }),
            ]);
        });
    });

    it("rejects a unique ARRAY container", () => {
        assert.throws(
            () =>
                validateContentFieldHierarchy([
                    createField({
                        key: "items",
                        type: ContentFieldType.ARRAY,
                        isUnique: true,
                        children: [
                            createField({
                                key: "name",
                            }),
                        ],
                    }),
                ]),
            /cannot be defined inside ARRAY structures/,
        );
    });

    it("rejects a unique field directly inside an ARRAY", () => {
        assert.throws(
            () =>
                validateContentFieldHierarchy([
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
                ]),
            /cannot be defined inside ARRAY structures/,
        );
    });

    it("rejects a unique field nested inside an OBJECT within an ARRAY", () => {
        assert.throws(
            () =>
                validateContentFieldHierarchy([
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
                ]),
            /cannot be defined inside ARRAY structures/,
        );
    });

    it("rejects duplicate sibling field keys", () => {
        assert.throws(
            () =>
                validateContentFieldHierarchy([
                    createField({ key: "name" }),
                    createField({ key: "name" }),
                ]),
            /Duplicate field key/,
        );
    });
});
