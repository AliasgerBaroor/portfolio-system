
import {
    MembershipStatus,
    Prisma,
    WorkspaceStatus,
} from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { getUnauthorizedPermissions } from "../authorization/permission-ceiling";
import { ALLOWED_PERMISSIONS, Permission } from "../../permissions";

interface UpdateWorkspaceRoleInput {
    name?: string;
    permissions?: string[];
}

export class WorkspaceRoleUpdateError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 400 | 403 | 404 | 409,
    ) {
        super(message);
        this.name = "WorkspaceRoleUpdateError";
    }
}

const BUILT_IN_ROLE_KEYS = new Set(["owner", "admin", "member"]);

function createRoleKey(name: string): string {
    return name
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export async function updateWorkspaceRole(
    userId: string,
    workspaceId: string,
    roleId: string,
    input: UpdateWorkspaceRoleInput,
) {
    if (input.name === undefined && input.permissions === undefined) {
        throw new WorkspaceRoleUpdateError(
            "At least one field (name or permissions) must be provided.",
            400,
        );
    }

    const data: {
        name?: string;
        key?: string;
        permissions?: string[];
    } = {};

    if (input.name !== undefined) {
        const name = input.name.trim();

        if (name.length < 2 || name.length > 50) {
            throw new WorkspaceRoleUpdateError(
                "Role name must be between 2 and 50 characters.",
                400,
            );
        }

        const key = createRoleKey(name);

        if (!key) {
            throw new WorkspaceRoleUpdateError(
                "A valid role key could not be generated.",
                400,
            );
        }

        data.name = name;
        data.key = key;
    }

    if (input.permissions !== undefined) {
        const permissions = [...new Set(input.permissions)];

        if (permissions.length === 0) {
            throw new WorkspaceRoleUpdateError(
                "At least one permission is required.",
                400,
            );
        }

        const invalidPermissions = permissions.filter(
            (permission) => !ALLOWED_PERMISSIONS.has(permission as Permission),
        );

        if (invalidPermissions.length > 0) {
            throw new WorkspaceRoleUpdateError(
                `Invalid permissions: ${invalidPermissions.join(", ")}`,
                400,
            );
        }

        data.permissions = permissions;
    }

    try {
        return await prisma.$transaction(
            async (tx) => {
                const workspace = await tx.workspace.findFirst({
                    where: {
                        id: workspaceId,
                        status: WorkspaceStatus.ACTIVE,
                        deletedAt: null,
                    },
                    select: {
                        id: true,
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
                    throw new WorkspaceRoleUpdateError(
                        "Workspace not found.",
                        404,
                    );
                }

                const membership = workspace.members[0];

                if (!membership) {
                    throw new WorkspaceRoleUpdateError(
                        "You do not have access to this workspace.",
                        404,
                    );
                }

                const actorPermissions = membership.role.permissions;

                if (
                    !Array.isArray(actorPermissions) ||
                    !actorPermissions.includes("workspace.roles.update")
                ) {
                    throw new WorkspaceRoleUpdateError(
                        "You do not have permission to perform this action.",
                        403,
                    );
                }

                const existingRole = await tx.workspaceRole.findFirst({
                    where: {
                        id: roleId,
                        workspaceId,
                    },
                    select: {
                        id: true,
                        key: true,
                        isSystem: true,
                    },
                });

                if (!existingRole) {
                    throw new WorkspaceRoleUpdateError(
                        "Workspace role not found.",
                        404,
                    );
                }

                if (
                    existingRole.isSystem ||
                    BUILT_IN_ROLE_KEYS.has(existingRole.key)
                ) {
                    throw new WorkspaceRoleUpdateError(
                        "Built-in workspace roles cannot be modified.",
                        403,
                    );
                }

                if (data.permissions !== undefined) {
                    const unauthorizedPermissions =
                        getUnauthorizedPermissions(
                            actorPermissions,
                            data.permissions,
                        );

                    if (unauthorizedPermissions === null) {
                        throw new WorkspaceRoleUpdateError(
                            "Invalid role permissions.",
                            400,
                        );
                    }

                    if (unauthorizedPermissions.length > 0) {
                        throw new WorkspaceRoleUpdateError(
                            "You cannot assign permissions that you do not possess.",
                            403,
                        );
                    }
                }

                return await tx.workspaceRole.update({
                    where: {
                        id: existingRole.id,
                    },
                    data,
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
    } catch (error) {
        if (error instanceof WorkspaceRoleUpdateError) {
            throw error;
        }

        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2002") {
                throw new WorkspaceRoleUpdateError(
                    "A role with this name already exists in the workspace.",
                    409,
                );
            }

            if (error.code === "P2025" || error.code === "P2034") {
                throw new WorkspaceRoleUpdateError(
                    "The role or workspace changed during this operation. Please retry.",
                    409,
                );
            }
        }

        throw error;
    }
}
