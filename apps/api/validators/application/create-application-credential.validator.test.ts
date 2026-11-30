
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    APPLICATION_CREDENTIAL_SCOPES,
} from "../../permissions/application-credential.permissions";

import {
    ApplicationCredentialScopeSchema,
    CreateApplicationCredentialSchema,
} from "./create-application-credential.validator";

describe("Application credential scope validation", () => {
    it("accepts every supported scope", () => {
        for (const scope of Object.values(APPLICATION_CREDENTIAL_SCOPES)) {
            assert.equal(
                ApplicationCredentialScopeSchema.safeParse(scope).success,
                true,
                `Expected ${scope} to be accepted`,
            );
        }
    });

    it("rejects legacy and unsupported scopes", () => {
        for (const scope of ["content.read", "content.write", "admin"]) {
            assert.equal(
                ApplicationCredentialScopeSchema.safeParse(scope).success,
                false,
                `Expected ${scope} to be rejected`,
            );
        }
    });

    it("rejects duplicate scopes", () => {
        const result = CreateApplicationCredentialSchema.safeParse({
            name: "Asset Upload",
            scopes: ["assets.write", "assets.write"],
        });

        assert.equal(result.success, false);
    });

    it("rejects credentials without scopes", () => {
        const result = CreateApplicationCredentialSchema.safeParse({
            name: "Asset Upload",
            scopes: [],
        });

        assert.equal(result.success, false);
    });
});
