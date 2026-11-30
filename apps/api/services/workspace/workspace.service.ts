
import { Prisma } from "@prisma/client";

import { prisma } from "../../lib/prisma";

import {
    ALL_PERMISSIONS,
    APPLICATION_PERMISSIONS,
    ASSET_PERMISSIONS,
    CONTENT_PERMISSIONS,
    WORKSPACE_PERMISSIONS,
} from "../../permissions";


function createSlug(value: string): string {
    return value
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

async function getUniqueWorkspaceSlug(
    tx: Prisma.TransactionClient,
    name: string,
): Promise<string> {
    const baseSlug = createSlug(name) || "workspace";

    let slug = baseSlug;
    let counter = 1;

    while (
        await tx.workspace.findUnique({
            where: { slug },
            select: { id: true },
        })
    ) {
        counter++;
        slug = `${baseSlug}-${counter}`;
    }

    return slug;
}

const allPermissions = Object.values(ALL_PERMISSIONS);

const adminPermissions = [
    WORKSPACE_PERMISSIONS.READ,
    WORKSPACE_PERMISSIONS.UPDATE,

    WORKSPACE_PERMISSIONS.MEMBERS_READ,
    WORKSPACE_PERMISSIONS.MEMBERS_INVITE,
    WORKSPACE_PERMISSIONS.MEMBERS_UPDATE,
    WORKSPACE_PERMISSIONS.MEMBERS_REMOVE,

    WORKSPACE_PERMISSIONS.ROLES_READ,
    WORKSPACE_PERMISSIONS.ROLES_CREATE,
    WORKSPACE_PERMISSIONS.ROLES_UPDATE,
    WORKSPACE_PERMISSIONS.ROLES_DELETE,

    APPLICATION_PERMISSIONS.CREATE,
    APPLICATION_PERMISSIONS.READ,
    APPLICATION_PERMISSIONS.UPDATE,
    APPLICATION_PERMISSIONS.DELETE,

    ...Object.values(CONTENT_PERMISSIONS),
    ...Object.values(ASSET_PERMISSIONS),
];

const memberPermissions = [
    WORKSPACE_PERMISSIONS.READ,
    WORKSPACE_PERMISSIONS.MEMBERS_READ,
    WORKSPACE_PERMISSIONS.ROLES_READ,

    APPLICATION_PERMISSIONS.READ,

    CONTENT_PERMISSIONS.MODEL_READ,
    CONTENT_PERMISSIONS.FIELD_READ,
    CONTENT_PERMISSIONS.ENTRY_READ,

    ASSET_PERMISSIONS.READ,
];

type CreateWorkspaceInput = {
    name: string;
    description?: string;
};

/**
 * Creates a workspace, its system roles, and the owner's membership
 * using an existing Prisma transaction.
 *
 * The caller is responsible for opening the transaction.
 */
export async function createWorkspaceInTransaction(
    tx: Prisma.TransactionClient,
    userId: string,
    input: CreateWorkspaceInput,
) {
    const slug = await getUniqueWorkspaceSlug(tx, input.name);

    const workspace = await tx.workspace.create({
        data: {
            name: input.name,
            slug,
            description: input.description ?? null,
            ownerId: userId,
            createdById: userId,
        },
    });

    const roles = [
        {
            name: "Owner",
            key: "owner",
            description: "Full access to the workspace.",
            permissions: allPermissions,
        },
        {
            name: "Admin",
            key: "admin",
            description:
                "Manages workspace settings, members, roles and applications.",
            permissions: adminPermissions,
        },
        {
            name: "Member",
            key: "member",
            description:
                "Can view the workspace, applications and content.",
            permissions: memberPermissions,
        },
    ];

    await tx.workspaceRole.createMany({
        data: roles.map((role) => ({
            workspaceId: workspace.id,
            name: role.name,
            key: role.key,
            description: role.description,
            permissions: role.permissions,
            isSystem: true,
        })),
    });

    const ownerRole = await tx.workspaceRole.findUniqueOrThrow({
        where: {
            workspaceId_key: {
                workspaceId: workspace.id,
                key: "owner",
            },
        },
    });

    await tx.workspaceMember.create({
        data: {
            workspaceId: workspace.id,
            userId,
            roleId: ownerRole.id,
            status: "ACTIVE",
        },
    });

    const createdRoles = await tx.workspaceRole.findMany({
        where: {
            workspaceId: workspace.id,
        },
    });

    return {
        ...workspace,
        roles: createdRoles,
    };
}

/**
 * Creates the user's default workspace if they do not already
 * own an active, non-deleted workspace.
 *
 * Safe to call repeatedly.
 */
export async function ensureDefaultWorkspace(userId: string) {
    const MAX_RETRIES = 3;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            return await prisma.$transaction(
                async (tx) => {
                    const existingWorkspace =
                        await tx.workspace.findFirst({
                            where: {
                                ownerId: userId,
                                status: "ACTIVE",
                                deletedAt: null,
                            },
                            select: {
                                id: true,
                            },
                        });

                    if (existingWorkspace) {
                        return null;
                    }

                    return createWorkspaceInTransaction(
                        tx,
                        userId,
                        {
                            name: "Personal Workspace",
                            description:
                                "Your personal workspace for managing applications and projects.",
                        },
                    );
                },
                {
                    isolationLevel:
                        Prisma.TransactionIsolationLevel.Serializable,
                },
            );
        } catch (error) {
            const isRetryable =
                error instanceof Prisma.PrismaClientKnownRequestError &&
                (error.code === "P2034" || error.code === "P2002");

            if (!isRetryable || attempt === MAX_RETRIES) {
                throw error;
            }
        }
    }

    throw new Error("Unable to provision the default workspace.");
}

/**
 * Normal user-initiated workspace creation.
 */
export async function createWorkspace(
    userId: string,
    input: CreateWorkspaceInput,
) {
    return prisma.$transaction((tx) =>
        createWorkspaceInTransaction(tx, userId, input),
    );
}
