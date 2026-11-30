
import { createHash, randomBytes } from "node:crypto";
import {
    InvitationStatus,
    MembershipStatus,
    Prisma,
    WorkspaceStatus,
} from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { WORKSPACE_PERMISSIONS } from "../../permissions";
import { getUnauthorizedPermissions } from "../authorization/permission-ceiling";

interface CreateWorkspaceInvitationInput {
    email: string;
    roleId: string;
}

function hashInvitationToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

export class WorkspaceInvitationCreationError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 400 | 403 | 404 | 409,
    ) {
        super(message);
        this.name = "WorkspaceInvitationCreationError";
    }
}

export async function createWorkspaceInvitation(
    userId: string,
    workspaceId: string,
    input: CreateWorkspaceInvitationInput,
) {
    const email = input.email.trim().toLowerCase();
    const now = new Date();

    const token = randomBytes(32).toString("hex");
    const tokenHash = hashInvitationToken(token);
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    try {
        const invitation = await prisma.$transaction(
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
                    throw new WorkspaceInvitationCreationError(
                        "Workspace not found.",
                        404,
                    );
                }

                const actorMembership = workspace.members[0];

                if (!actorMembership) {
                    throw new WorkspaceInvitationCreationError(
                        "You do not have access to this workspace.",
                        404,
                    );
                }

                const actorPermissions =
                    actorMembership.role.permissions;

                if (
                    !Array.isArray(actorPermissions) ||
                    !actorPermissions.includes(
                        WORKSPACE_PERMISSIONS.MEMBERS_INVITE,
                    )
                ) {
                    throw new WorkspaceInvitationCreationError(
                        "You do not have permission to perform this action.",
                        403,
                    );
                }

                const role = await tx.workspaceRole.findFirst({
                    where: {
                        id: input.roleId,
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
                    throw new WorkspaceInvitationCreationError(
                        "The selected role does not belong to this workspace.",
                        404,
                    );
                }

                if (role.key === "owner") {
                    throw new WorkspaceInvitationCreationError(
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
                    throw new WorkspaceInvitationCreationError(
                        "Invalid role permissions.",
                        400,
                    );
                }

                if (unauthorizedPermissions.length > 0) {
                    throw new WorkspaceInvitationCreationError(
                        "You cannot invite someone with a role containing permissions that you do not possess.",
                        403,
                    );
                }

                const existingUser = await tx.user.findUnique({
                    where: {
                        email,
                    },
                    select: {
                        id: true,
                    },
                });

                if (existingUser) {
                    const existingMembership =
                        await tx.workspaceMember.findUnique({
                            where: {
                                workspaceId_userId: {
                                    workspaceId,
                                    userId: existingUser.id,
                                },
                            },
                            select: {
                                status: true,
                            },
                        });

                    if (
                        existingMembership?.status ===
                        MembershipStatus.ACTIVE
                    ) {
                        throw new WorkspaceInvitationCreationError(
                            "This user is already a workspace member.",
                            409,
                        );
                    }

                    if (existingMembership) {
                        throw new WorkspaceInvitationCreationError(
                            "This user already has a workspace membership. Resolve that membership before inviting them.",
                            409,
                        );
                    }
                }

                const pendingInvitation =
                    await tx.workspaceInvitation.findFirst({
                        where: {
                            workspaceId,
                            email,
                            status: InvitationStatus.PENDING,
                            expiresAt: {
                                gt: now,
                            },
                        },
                        select: {
                            id: true,
                        },
                    });

                if (pendingInvitation) {
                    throw new WorkspaceInvitationCreationError(
                        "A pending invitation already exists for this email.",
                        409,
                    );
                }

                await tx.workspaceInvitation.updateMany({
                    where: {
                        workspaceId,
                        email,
                        status: InvitationStatus.PENDING,
                        expiresAt: {
                            lte: now,
                        },
                    },
                    data: {
                        status: InvitationStatus.EXPIRED,
                    },
                });

                return tx.workspaceInvitation.create({
                    data: {
                        workspaceId,
                        email,
                        roleId: role.id,
                        invitedById: userId,
                        tokenHash,
                        expiresAt,
                    },
                    select: {
                        id: true,
                        email: true,
                        status: true,
                        expiresAt: true,
                        createdAt: true,
                        role: {
                            select: {
                                id: true,
                                name: true,
                                key: true,
                            },
                        },
                    },
                });
            },
            {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            },
        );

        return {
            invitation,
            token,
        };
    } catch (error) {
        if (error instanceof WorkspaceInvitationCreationError) {
            throw error;
        }

        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2034" || error.code === "P2002") {
                throw new WorkspaceInvitationCreationError(
                    "The invitation or membership changed during this operation. Please refresh and retry.",
                    409,
                );
            }
        }

        throw error;
    }
}
