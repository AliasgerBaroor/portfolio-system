import { WORKSPACE_PERMISSIONS } from "./workspace.permissions";
import { APPLICATION_PERMISSIONS } from "./application.permissions";
import { CONTENT_PERMISSIONS } from "./content.permissions";
import { ASSET_PERMISSIONS } from "./asset.permissions";

export const ALL_PERMISSIONS = {
    ...WORKSPACE_PERMISSIONS,
    ...APPLICATION_PERMISSIONS,
    ...CONTENT_PERMISSIONS,
    ...ASSET_PERMISSIONS,
} as const;

export type Permission =
    (typeof ALL_PERMISSIONS)[keyof typeof ALL_PERMISSIONS];

export const ALLOWED_PERMISSIONS = new Set<Permission>(
    Object.values(ALL_PERMISSIONS)
);