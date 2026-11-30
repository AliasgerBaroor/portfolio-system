
UPDATE "WorkspaceRole"
SET
    "permissions" = CASE "key"
        WHEN 'owner' THEN
            '[
                "workspace.read",
                "workspace.update",
                "workspace.delete",
                "workspace.members.read",
                "workspace.members.invite",
                "workspace.members.update",
                "workspace.members.remove",
                "workspace.roles.read",
                "workspace.roles.create",
                "workspace.roles.update",
                "workspace.roles.delete",
                "applications.create",
                "applications.read",
                "applications.update",
                "applications.delete",
                "content.models.create",
                "content.models.read",
                "content.models.update",
                "content.models.archive",
                "content.fields.create",
                "content.fields.read",
                "content.fields.update",
                "content.fields.delete",
                "content.entries.create",
                "content.entries.read",
                "content.entries.update",
                "content.entries.delete",
                "content.entries.publish",
                "assets.read",
                "assets.create",
                "assets.update",
                "assets.delete"
            ]'::jsonb

        WHEN 'admin' THEN
            '[
                "workspace.read",
                "workspace.update",
                "workspace.members.read",
                "workspace.members.invite",
                "workspace.members.update",
                "workspace.members.remove",
                "workspace.roles.read",
                "workspace.roles.create",
                "workspace.roles.update",
                "workspace.roles.delete",
                "applications.create",
                "applications.read",
                "applications.update",
                "applications.delete",
                "content.models.create",
                "content.models.read",
                "content.models.update",
                "content.models.archive",
                "content.fields.create",
                "content.fields.read",
                "content.fields.update",
                "content.fields.delete",
                "content.entries.create",
                "content.entries.read",
                "content.entries.update",
                "content.entries.delete",
                "content.entries.publish",
                "assets.read",
                "assets.create",
                "assets.update",
                "assets.delete"
            ]'::jsonb

        WHEN 'member' THEN
            '[
                "workspace.read",
                "workspace.members.read",
                "workspace.roles.read",
                "applications.read",
                "content.models.read",
                "content.fields.read",
                "content.entries.read",
                "assets.read"
            ]'::jsonb
    END,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE
    "isSystem" = true
    AND "key" IN ('owner', 'admin', 'member');
