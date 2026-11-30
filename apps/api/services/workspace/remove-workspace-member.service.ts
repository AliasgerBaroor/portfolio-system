
import {
    MembershipStatus,
    Prisma,
    WorkspaceStatus,
} from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { WORKSPACE_PERMISSIONS } from "../../permissions";

export class RemoveWorkspaceMemberError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 403 | 404 | 409,
    ) {
        super(message);
        this.name = "RemoveWorkspaceMemberError";
    }
}

export async function removeWorkspaceMember(
    userId: string,
    workspaceId: string,
    memberId: string,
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
                        ownerId: true,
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
                    throw new RemoveWorkspaceMemberError(
                        "Workspace not found.",
                        404,
                    );
                }

                const actorMembership = workspace.members[0];

                if (!actorMembership) {
                    throw new RemoveWorkspaceMemberError(
                        "You do not have access to this workspace.",
                        404,
                    );
                }

                const permissions = actorMembership.role.permissions;

                if (
                    !Array.isArray(permissions) ||
                    !permissions.includes(
                        WORKSPACE_PERMISSIONS.MEMBERS_REMOVE,
                    )
                ) {
                    throw new RemoveWorkspaceMemberError(
                        "You do not have permission to perform this action.",
                        403,
                    );
                }

                const member = await tx.workspaceMember.findFirst({
                    where: {
                        id: memberId,
                        workspaceId,
                        status: {
                            in: [
                                MembershipStatus.ACTIVE,
                                MembershipStatus.SUSPENDED,
                            ],
                        },
                    },
                    select: {
                        id: true,
                        userId: true,
                        status: true,
                    },
                });

                if (!member) {
                    throw new RemoveWorkspaceMemberError(
                        "Workspace member not found.",
                        404,
                    );
                }

                if (member.userId === workspace.ownerId) {
                    throw new RemoveWorkspaceMemberError(
                        "The workspace owner cannot be removed.",
                        409,
                    );
                }

                if (member.userId === userId) {
                    throw new RemoveWorkspaceMemberError(
                        "You cannot remove yourself from the workspace.",
                        409,
                    );
                }

                const result = await tx.workspaceMember.deleteMany({
                    where: {
                        id: member.id,
                        workspaceId,
                        userId: member.userId,
                        status: member.status,
                    },
                });

                if (result.count !== 1) {
                    throw new RemoveWorkspaceMemberError(
                        "The membership could not be removed. It may have changed; refresh and try again.",
                        409,
                    );
                }

                return {
                    memberId: member.id,
                    userId: member.userId,
                    status: "REMOVED" as const,
                };
            },
            {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            },
        );
    } catch (error) {
        if (error instanceof RemoveWorkspaceMemberError) {
            throw error;
        }

        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            (error.code === "P2034" || error.code === "P2025")
        ) {
            throw new RemoveWorkspaceMemberError(
                "The workspace or membership changed during this operation. Please retry.",
                409,
            );
        }

        throw error;
    }
}
