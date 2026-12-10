import {
    ApplicationType,
    Prisma,
} from "@prisma/client";

import type { CreateContentModelInput } from "../../validators/content-model/create-content-model.validator";
import type { DefaultContentField } from "../../defaults";
import { createContentModelInTransaction } from "./content-model.service";
import { DEFAULT_CONTENT_MODELS } from "../../defaults";

function normalizeFields(
    fields: DefaultContentField[],
): CreateContentModelInput["fields"] {
    return fields.map((field) => ({
        ...field,
        children: normalizeFields(field.children ?? []),
    }));
}

export async function initializeDefaultContentModels(
    tx: Prisma.TransactionClient,
    applicationId: string,
    applicationType: ApplicationType,
    createdById: string,
) {
    const defaultModels = DEFAULT_CONTENT_MODELS[applicationType];

    const createdModels = [];

    for (const model of defaultModels) {
        const createdModel = await createContentModelInTransaction(
            tx,
            applicationId,
            createdById,
            {
                name: model.name,
                slug: model.slug,
                description: model.description,
                fields: normalizeFields(model.fields),
            },
        );

        createdModels.push(createdModel);
    }

    return createdModels;
}