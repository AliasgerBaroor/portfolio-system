import { createHash } from "node:crypto";
import {
    InvitationStatus,
    MembershipStatus,
    Prisma,
    WorkspaceStatus,
} from "@prisma/client";

import { prisma } from "../../lib/prisma";

export class InvitationAcceptanceError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 400 | 403 | 404 | 409,
    ) {
        super(message);
        this.name = "InvitationAcceptanceError";
    }
}

function hashInvitationToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

export async function acceptWorkspaceInvitation(
    userId: string,
    userEmail: string,
    token: string,
) {
    const normalizedEmail = userEmail.trim().toLowerCase();
    const tokenHash = hashInvitationToken(token);
    const now = new Date();

    // Read first so we can return a useful error for expired invitations.
    const invitation = await prisma.workspaceInvitation.findUnique({
        where: { tokenHash },
        select: {
            id: true,
            workspaceId: true,
            email: true,
            roleId: true,
            status: true,
            expiresAt: true,
            workspace: {
                select: {
                    status: true,
                    deletedAt: true,
                },
            },
        },
    });

    if (!invitation) {
        throw new InvitationAcceptanceError(
            "Invitation not found.",
            404,
        );
    }

    if (invitation.status !== InvitationStatus.PENDING) {
        throw new InvitationAcceptanceError(
            "This invitation is no longer pending.",
            409,
        );
    }

    if (invitation.expiresAt <= now) {
        await prisma.workspaceInvitation.updateMany({
            where: {
                id: invitation.id,
                status: InvitationStatus.PENDING,
                expiresAt: {
                    lte: now,
                },
            },
            data: {
                status: InvitationStatus.EXPIRED,
            },
        });

        throw new InvitationAcceptanceError(
            "This invitation has expired.",
            400,
        );
    }

    if (
        invitation.workspace.status !== WorkspaceStatus.ACTIVE ||
        invitation.workspace.deletedAt !== null
    ) {
        throw new InvitationAcceptanceError(
            "This workspace is no longer active.",
            409,
        );
    }

    if (invitation.email.trim().toLowerCase() !== normalizedEmail) {
        throw new InvitationAcceptanceError(
            "This invitation belongs to a different email address.",
            403,
        );
    }

    try {
        return await prisma.$transaction(
        async (tx) => {
            // Recheck workspace state inside the transaction.
            const workspace = await tx.workspace.findFirst({
                where: {
                    id: invitation.workspaceId,
                    status: WorkspaceStatus.ACTIVE,
                    deletedAt: null,
                },
                select: { id: true },
            });

            if (!workspace) {
                throw new InvitationAcceptanceError(
                    "This workspace is no longer active.",
                    409,
                );
            }

            // Verify the invitation role still belongs to this workspace
            // and is not the Owner role.
            const role = await tx.workspaceRole.findFirst({
                where: {
                    id: invitation.roleId,
                    workspaceId: invitation.workspaceId,
                },
                select: { key: true },
            });

            if (!role || role.key === "owner") {
                throw new InvitationAcceptanceError(
                    "This invitation has an invalid workspace role.",
                    409,
                );
            }

            const existingMembership = await tx.workspaceMember.findUnique({
                where: {
                    workspaceId_userId: {
                        workspaceId: invitation.workspaceId,
                        userId,
                    },
                },
                select: { id: true },
            });

            if (existingMembership) {
                throw new InvitationAcceptanceError(
                    "You already have a membership in this workspace.",
                    409,
                );
            }

                const acceptanceTime = new Date();

                const claimedInvitation = await tx.workspaceInvitation.updateMany({
                    where: {
                        id: invitation.id,
                        tokenHash,
                        status: InvitationStatus.PENDING,
                        expiresAt: { gt: acceptanceTime },
                    },
                    data: {
                        status: InvitationStatus.ACCEPTED,
                        acceptedAt: acceptanceTime,
                    },
                });

            if (claimedInvitation.count !== 1) {
                throw new InvitationAcceptanceError(
                    "This invitation has already been used or has expired.",
                    409,
                );
            }

            return tx.workspaceMember.create({
                data: {
                    workspaceId: invitation.workspaceId,
                    userId,
                    roleId: invitation.roleId,
                    status: MembershipStatus.ACTIVE,
                    joinedAt: acceptanceTime,
                },
                select: {
                    id: true,
                    workspaceId: true,
                    userId: true,
                    status: true,
                    joinedAt: true,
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
    } catch (error) {
        if (error instanceof InvitationAcceptanceError) {
            throw error;
        }

        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2034" || error.code === "P2002") {
                throw new InvitationAcceptanceError(
                    "This invitation could not be accepted because it has already been used or a membership already exists.",
                    409,
                );
            }
        }

        throw error;
    }
}