export function getUnauthorizedPermissions(
    actorPermissions: unknown,
    targetPermissions: unknown,
): string[] | null {
    if (
        !Array.isArray(targetPermissions) ||
        !targetPermissions.every(
            (permission): permission is string =>
                typeof permission === "string",
        )
    ) {
        return null;
    }

    const actorPermissionSet = new Set(
        Array.isArray(actorPermissions)
            ? actorPermissions.filter(
                (permission): permission is string =>
                    typeof permission === "string",
            )
            : [],
    );

    return targetPermissions.filter(
        (permission) => !actorPermissionSet.has(permission),
    );
}