
"use client";

import {
    GridCard,
    type GridCardBadge,
    type GridCardStatus,
} from "@workspace/ui/components/grid-card";

export interface ApplicationCardData {
    id: string;
    name: string;
    slug: string;
    description?: string | null;

    type: string;
    integrationMode: string;
    status: string;

    updatedAt?: string | Date | null;

    _count?: {
        environments?: number;
    };
}

interface ApplicationCardProps {
    application: ApplicationCardData;

    onOpen: (application: ApplicationCardData) => void;
    onSettings: (application: ApplicationCardData) => void;
}

const applicationTypeLabels: Record<string, string> = {
    WEBSITE: "Website",
    PORTFOLIO: "Portfolio",
    WEB_APP: "Web application",
    MOBILE_APP: "Mobile application",
    INTERNAL_TOOL: "Internal tool",
    OTHER: "Other",
};

function getStatus(status: string): GridCardStatus {
    switch (status.toUpperCase()) {
        case "ACTIVE":
            return {
                label: "Active",
                tone: "success",
            };

        case "SUSPENDED":
            return {
                label: "Suspended",
                tone: "warning",
            };

        default:
            return {
                label: status,
                tone: "muted",
            };
    }
}

function getUpdatedLabel(date?: string | Date | null) {
    if (!date) return "Not updated yet";

    const timestamp = new Date(date).getTime();

    if (!Number.isFinite(timestamp)) {
        return "Updated date unavailable";
    }

    const difference = timestamp - Date.now();
    const absoluteDifference = Math.abs(difference);

    const units = [
        { unit: "year", value: 31536000000 },
        { unit: "month", value: 2592000000 },
        { unit: "week", value: 604800000 },
        { unit: "day", value: 86400000 },
        { unit: "hour", value: 3600000 },
        { unit: "minute", value: 60000 },
    ] as const;

    const formatter = new Intl.RelativeTimeFormat("en", {
        numeric: "auto",
    });

    const selected =
        units.find((item) => absoluteDifference >= item.value) ??
        { unit: "minute" as const, value: 60000 };

    const amount = Math.round(difference / selected.value);

    return `Updated ${formatter.format(amount, selected.unit)}`;
}

export default function ApplicationCard({
    application,
    onOpen,
    onSettings,
}: ApplicationCardProps) {
    const badges: GridCardBadge[] = [
        {
            label:
                applicationTypeLabels[application.type] ??
                application.type,
        },
        {
            label: application.integrationMode,
            tone: "muted",
        },
    ];

    const environmentCount =
        application._count?.environments;

    if (environmentCount !== undefined) {
        badges.push({
            label: `${environmentCount} ${environmentCount === 1 ? "environment" : "environments"
                }`,
            tone: "muted",
        });
    }

    return (
        <GridCard
            title={application.name}
            subtitle={application.slug}
            description={application.description || "No description."}
            status={getStatus(application.status)}
            badges={badges}
            footer={getUpdatedLabel(application.updatedAt)}
            actions={[
                {
                    id: "settings",
                    label: "Settings",
                    variant: "secondary",
                    onClick: () => onSettings(application),
                },
                {
                    id: "open",
                    label: "Open",
                    variant: "primary",
                    onClick: () => onOpen(application),
                },
            ]}
        />
    );
}
