import { ApplicationStatus } from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { requireWorkspacePermission } from "../authorization/workspace-permission.service";

export class ApplicationArchiveNotFoundError extends Error {
    constructor() {
        super("Application not found.");
        this.name = "ApplicationArchiveNotFoundError";
    }
}

export async function archiveApplication(
    userId: string,
    workspaceId: string,
    applicationId: string,
) {
    await requireWorkspacePermission(
        userId,
        workspaceId,
        "applications.update",
    );

    const result = await prisma.application.updateMany({
        where: {
            id: applicationId,
            workspaceId,
            status: ApplicationStatus.ACTIVE,
            deletedAt: null,
        },
        data: {
            status: ApplicationStatus.ARCHIVED,
        },
    });

    if (result.count === 0) {
        throw new ApplicationArchiveNotFoundError();
    }

    return {
        applicationId,
        status: ApplicationStatus.ARCHIVED,
    };
}