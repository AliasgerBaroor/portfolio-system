import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { ListAssetsSchema } from "./list-assets.validator";

describe("List assets validation", () => {
    it("applies default pagination", () => {
        assert.deepEqual(
            ListAssetsSchema.parse({}),
            { page: 1, limit: 20 },
        );
    });

    it("coerces valid query strings into numbers", () => {
        assert.deepEqual(
            ListAssetsSchema.parse({ page: "2", limit: "50" }),
            { page: 2, limit: 50 },
        );
    });

    it("rejects page numbers below 1", () => {
        assert.equal(
            ListAssetsSchema.safeParse({ page: "0" }).success,
            false,
        );
    });

    it("rejects limits below 1", () => {
        assert.equal(
            ListAssetsSchema.safeParse({ limit: "0" }).success,
            false,
        );
    });

    it("rejects limits above 100", () => {
        assert.equal(
            ListAssetsSchema.safeParse({ limit: "101" }).success,
            false,
        );
    });

    it("rejects non-integer pagination values", () => {
        assert.equal(
            ListAssetsSchema.safeParse({ page: "1.5" }).success,
            false,
        );
    });
});
