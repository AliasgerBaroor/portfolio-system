
import {
    MembershipStatus,
    Prisma,
    WorkspaceStatus,
} from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { WORKSPACE_PERMISSIONS } from "../../permissions";
import { getUnauthorizedPermissions } from "../authorization/permission-ceiling";

export class WorkspaceMemberRoleError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 400 | 403 | 404 | 409,
    ) {
        super(message);
        this.name = "WorkspaceMemberRoleError";
    }
}

export async function updateWorkspaceMemberRole(
    userId: string,
    workspaceId: string,
    memberId: string,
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
                    throw new WorkspaceMemberRoleError(
                        "Workspace not found.",
                        404,
                    );
                }

                const actorMembership = workspace.members[0];

                if (!actorMembership) {
                    throw new WorkspaceMemberRoleError(
                        "You do not have access to this workspace.",
                        404,
                    );
                }

                const actorPermissions =
                    actorMembership.role.permissions;

                if (
                    !Array.isArray(actorPermissions) ||
                    !actorPermissions.includes(
                        WORKSPACE_PERMISSIONS.MEMBERS_UPDATE,
                    )
                ) {
                    throw new WorkspaceMemberRoleError(
                        "You do not have permission to perform this action.",
                        403,
                    );
                }

                const member = await tx.workspaceMember.findFirst({
                    where: {
                        id: memberId,
                        workspaceId,
                        status: MembershipStatus.ACTIVE,
                    },
                    select: {
                        id: true,
                        userId: true,
                        roleId: true,
                    },
                });

                if (!member) {
                    throw new WorkspaceMemberRoleError(
                        "Active workspace member not found.",
                        404,
                    );
                }

                if (member.userId === workspace.ownerId) {
                    throw new WorkspaceMemberRoleError(
                        "The workspace owner's role cannot be changed.",
                        409,
                    );
                }

                if (member.userId === userId) {
                    throw new WorkspaceMemberRoleError(
                        "You cannot change your own role.",
                        409,
                    );
                }

                const role = await tx.workspaceRole.findFirst({
                    where: {
                        id: roleId,
                        workspaceId,
                    },
                    select: {
                        id: true,
                        name: true,
                        key: true,
                        permissions: true,
                    },
                });

                if (!role) {
                    throw new WorkspaceMemberRoleError(
                        "Role not found in this workspace.",
                        404,
                    );
                }

                if (member.roleId === role.id) {
                    throw new WorkspaceMemberRoleError(
                        "Member already has this role.",
                        409,
                    );
                }

                if (role.key === "owner") {
                    throw new WorkspaceMemberRoleError(
                        "The Owner role can only belong to the workspace owner.",
                        403,
                    );
                }

                const unauthorizedPermissions =
                    getUnauthorizedPermissions(
                        actorPermissions,
                        role.permissions,
                    );

                if (unauthorizedPermissions === null) {
                    throw new WorkspaceMemberRoleError(
                        "Invalid role permissions.",
                        400,
                    );
                }

                if (unauthorizedPermissions.length > 0) {
                    throw new WorkspaceMemberRoleError(
                        "You cannot assign a role with permissions that you do not possess.",
                        403,
                    );
                }

                const updateResult = await tx.workspaceMember.updateMany({
                    where: {
                        id: member.id,
                        workspaceId,
                        userId: member.userId,
                        roleId: member.roleId,
                        status: MembershipStatus.ACTIVE,
                    },
                    data: {
                        roleId: role.id,
                    },
                });

                if (updateResult.count !== 1) {
                    throw new WorkspaceMemberRoleError(
                        "The member's role or status changed during this operation. Please retry.",
                        409,
                    );
                }

                return await tx.workspaceMember.findUniqueOrThrow({
                    where: {
                        id: member.id,
                    },
                    select: {
                        id: true,
                        workspaceId: true,
                        userId: true,
                        status: true,
                        updatedAt: true,
                        role: {
                            select: {
                                id: true,
                                name: true,
                                key: true,
                                permissions: true,
                            },
                        },
                    },
                });
            },
            {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            },
        );
    } catch (error) {
        if (error instanceof WorkspaceMemberRoleError) {
            throw error;
        }

        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            (error.code === "P2034" || error.code === "P2025")
        ) {
            throw new WorkspaceMemberRoleError(
                "The workspace or member changed during this operation. Please retry.",
                409,
            );
        }

        throw error;
    }
}
