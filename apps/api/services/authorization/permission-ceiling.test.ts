import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { getUnauthorizedPermissions } from "./permission-ceiling";

describe("Permission ceiling", () => {
    it("allows a target role with a subset of actor permissions", () => {
        const result = getUnauthorizedPermissions(
            ["workspace.read", "workspace.members.update", "content.entries.read"],
            ["workspace.read", "content.entries.read"],
        );

        assert.deepEqual(result, []);
    });

    it("returns permissions the actor does not possess", () => {
        const result = getUnauthorizedPermissions(
            ["workspace.read", "workspace.members.update"],
            ["workspace.read", "workspace.delete", "content.entries.publish"],
        );

        assert.deepEqual(result, [
            "workspace.delete",
            "content.entries.publish",
        ]);
    });

    it("allows an empty target permission list", () => {
        assert.deepEqual(
            getUnauthorizedPermissions(["workspace.read"], []),
            [],
        );
    });

    it("rejects malformed target permissions", () => {
        assert.equal(
            getUnauthorizedPermissions(["workspace.read"], null),
            null,
        );

        assert.equal(
            getUnauthorizedPermissions(["workspace.read"], ["workspace.read", 123]),
            null,
        );
    });

    it("treats malformed actor permissions as no permissions", () => {
        assert.deepEqual(
            getUnauthorizedPermissions(null, ["workspace.read"]),
            ["workspace.read"],
        );

        assert.deepEqual(
            getUnauthorizedPermissions(["workspace.read", 123], ["workspace.read", "workspace.delete"]),
            ["workspace.delete"],
        );
    });
});