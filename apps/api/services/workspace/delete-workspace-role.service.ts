import {
    MembershipStatus,
    Prisma,
    WorkspaceStatus,
} from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { requireWorkspacePermission } from "../authorization/workspace-permission.service";

export class WorkspaceRoleDeletionError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 403 | 404 | 409,
    ) {
        super(message);
        this.name = "WorkspaceRoleDeletionError";
    }
}

const BUILT_IN_ROLE_KEYS = new Set(["owner", "admin", "member"]);

export async function deleteWorkspaceRole(
    userId: string,
    workspaceId: string,
    roleId: string,
) {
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
                    throw new WorkspaceRoleDeletionError(
                        "Workspace not found.",
                        404,
                    );
                }

                const membership = workspace.members[0];

                if (!membership) {
                    throw new WorkspaceRoleDeletionError(
                        "You do not have access to this workspace.",
                        404,
                    );
                }

                const permissions = membership.role.permissions;

                if (
                    !Array.isArray(permissions) ||
                    !permissions.includes("workspace.roles.delete")
                ) {
                    throw new WorkspaceRoleDeletionError(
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
                        name: true,
                        key: true,
                        isSystem: true,
                        _count: {
                            select: {
                                members: true,
                                invitations: true,
                            },
                        },
                    },
                });

                if (!existingRole) {
                    throw new WorkspaceRoleDeletionError(
                        "Workspace role not found.",
                        404,
                    );
                }

                if (
                    existingRole.isSystem ||
                    BUILT_IN_ROLE_KEYS.has(existingRole.key)
                ) {
                    throw new WorkspaceRoleDeletionError(
                        "Built-in workspace roles cannot be deleted.",
                        403,
                    );
                }

                if (
                    existingRole._count.members > 0 ||
                    existingRole._count.invitations > 0
                ) {
                    throw new WorkspaceRoleDeletionError(
                        "This role cannot be deleted because it is assigned to members or referenced by invitations.",
                        409,
                    );
                }

                await tx.workspaceRole.delete({
                    where: {
                        id: existingRole.id,
                    },
                });

                return {
                    roleId: existingRole.id,
                    name: existingRole.name,
                    key: existingRole.key,
                    status: "DELETED" as const,
                };
            },
            {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            },
        );
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            (error.code === "P2003" ||
                error.code === "P2025" ||
                error.code === "P2034")
        ) {
            throw new WorkspaceRoleDeletionError(
                "The role could not be deleted because it is still referenced, no longer exists, or a concurrent change occurred. Please try again.",
                409,
            );
        }

        throw error;
    }
}
