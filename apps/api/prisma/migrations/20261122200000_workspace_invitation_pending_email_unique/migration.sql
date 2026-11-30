-- Allow only one pending invitation per workspace and email.
-- LOWER(email) enforces case-insensitive uniqueness.

CREATE UNIQUE INDEX "WorkspaceInvitation_one_pending_per_email"
ON "WorkspaceInvitation" ("workspaceId", LOWER("email"))
WHERE "status" = 'PENDING';
