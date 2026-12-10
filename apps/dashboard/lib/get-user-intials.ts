export function getUserInitials(fullName: string) {
    const [firstName = "", lastName = ""] = fullName.trim().split(/\s+/);

    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}