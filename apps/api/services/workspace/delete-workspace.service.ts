
import {
    MembershipStatus,
    Prisma,
    WorkspaceStatus,
} from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { WORKSPACE_PERMISSIONS } from "../../permissions";

export class WorkspaceDeletionError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 403 | 404 | 409,
    ) {
        super(message);
        this.name = "WorkspaceDeletionError";
    }
}

export async function deleteWorkspace(
    userId: string,
    workspaceId: string,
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
                    return null;
                }

                const membership = workspace.members[0];

                if (!membership) {
                    throw new WorkspaceDeletionError(
                        "You do not have access to this workspace.",
                        404,
                    );
                }

                const permissions = membership.role.permissions;

                if (
                    !Array.isArray(permissions) ||
                    !permissions.includes(WORKSPACE_PERMISSIONS.DELETE)
                ) {
                    throw new WorkspaceDeletionError(
                        "You do not have permission to perform this action.",
                        403,
                    );
                }

                const result = await tx.workspace.updateMany({
                    where: {
                        id: workspaceId,
                        status: WorkspaceStatus.ACTIVE,
                        deletedAt: null,
                    },
                    data: {
                        status: WorkspaceStatus.ARCHIVED,
                        deletedAt: new Date(),
                    },
                });

                if (result.count !== 1) {
                    return null;
                }

                return {
                    id: workspaceId,
                    status: WorkspaceStatus.ARCHIVED,
                    deleted: true,
                };
            },
            {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            },
        );
    } catch (error) {
        if (error instanceof WorkspaceDeletionError) {
            throw error;
        }

        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            (error.code === "P2034" || error.code === "P2025")
        ) {
            throw new WorkspaceDeletionError(
                "The workspace changed during this operation. Please retry.",
                409,
            );
        }

        throw error;
    }
}
