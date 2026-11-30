import {
    MembershipStatus,
    Prisma,
    WorkspaceStatus,
} from "@prisma/client";

import { prisma } from "../../lib/prisma";
import {
    WorkspacePermissionError,
} from "../authorization/workspace-permission.service";
import { getUnauthorizedPermissions } from "../authorization/permission-ceiling";
import { ALLOWED_PERMISSIONS, Permission } from "../../permissions";
interface CreateWorkspaceRoleInput {
    name: string;
    permissions: string[];
}

export class WorkspaceRoleCreationError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 400 | 403 | 404 | 409,
    ) {
        super(message);
        this.name = "WorkspaceRoleCreationError";
    }
}

function createRoleKey(name: string): string {
    return name
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export async function createWorkspaceRole(
    userId: string,
    workspaceId: string,
    input: CreateWorkspaceRoleInput,
) {
    const name = input.name.trim();
    const key = createRoleKey(name);
    const permissions = [...new Set(input.permissions)];

    if (name.length < 2 || name.length > 50) {
        throw new WorkspaceRoleCreationError(
            "Role name must be between 2 and 50 characters.",
            400,
        );
    }

    if (!key) {
        throw new WorkspaceRoleCreationError(
            "A valid role key could not be generated.",
            400,
        );
    }

    if (new Set(["owner", "admin", "member"]).has(key)) {
        throw new WorkspaceRoleCreationError(
            "This role key is reserved for built-in workspace roles.",
            409,
        );
    }

    if (permissions.length === 0) {
        throw new WorkspaceRoleCreationError(
            "At least one permission is required.",
            400,
        );
    }
    const invalidPermissions = permissions.filter(
        (permission) => !ALLOWED_PERMISSIONS.has(permission as Permission),
    );

    if (invalidPermissions.length > 0) {
        throw new WorkspaceRoleCreationError(
            `Invalid permissions: ${invalidPermissions.join(", ")}`,
            400,
        );
    }

    return prisma.$transaction(
        async (tx) => {
            const workspace = await tx.workspace.findFirst({
                where: {
                    id: workspaceId,
                    status: WorkspaceStatus.ACTIVE,
                    deletedAt: null,
                },
                select: {
                    members: {
                        where: {
                            userId,
                            status: MembershipStatus.ACTIVE,
                        },
                        select: {
                            role: {
                                select: {
                                    permissions: true,
                                },
                            },
                        },
                        take: 1,
                    },
                },
            });

            if (!workspace) {
                throw new WorkspacePermissionError(
                    "Workspace not found.",
                    404,
                );
            }

            const membership = workspace.members[0];

            if (!membership) {
                throw new WorkspacePermissionError(
                    "You do not have access to this workspace.",
                    404,
                );
            }

            const actorPermissions = membership.role.permissions;

            if (
                !Array.isArray(actorPermissions) ||
                !actorPermissions.includes("workspace.roles.create")
            ) {
                throw new WorkspacePermissionError(
                    "You do not have permission to perform this action.",
                    403,
                );
            }

            const unauthorizedPermissions = getUnauthorizedPermissions(
                actorPermissions,
                permissions,
            );

            if (unauthorizedPermissions === null) {
                throw new WorkspaceRoleCreationError(
                    "Invalid role permissions.",
                    400,
                );
            }

            if (unauthorizedPermissions.length > 0) {
                throw new WorkspaceRoleCreationError(
                    "You cannot assign permissions that you do not possess.",
                    403,
                );
            }

            const existingRole = await tx.workspaceRole.findUnique({
                where: {
                    workspaceId_key: {
                        workspaceId,
                        key,
                    },
                },
                select: {
                    id: true,
                },
            });

            if (existingRole) {
                throw new WorkspaceRoleCreationError(
                    "A role with this name already exists in the workspace.",
                    409,
                );
            }

            return tx.workspaceRole.create({
                data: {
                    workspaceId,
                    name,
                    key,
                    permissions,
                },
                select: {
                    id: true,
                    name: true,
                    key: true,
                    permissions: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
        },
        {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
    );
}