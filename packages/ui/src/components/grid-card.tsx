
import type { ReactNode } from "react";

export type GridCardTone = "default" | "muted" | "success" | "warning";

export interface GridCardBadge {
    label: string;
    tone?: GridCardTone;
}

export interface GridCardStatus {
    label: string;
    tone?: GridCardTone;
}

export interface GridCardAction {
    id: string;
    label: string;
    variant?: "primary" | "secondary";
    onClick: () => void;
    disabled?: boolean;
}

export interface GridCardProps {
    title: string;
    subtitle?: string;
    description?: string;

    status?: GridCardStatus;
    badges?: GridCardBadge[];
    metadata?: ReactNode;

    actions?: GridCardAction[];

    footer?: ReactNode;
    children?: ReactNode;

    className?: string;
}

const badgeStyles: Record<GridCardTone, string> = {
    default: "border-[#221E15] bg-white text-[#221E15]",
    muted: "border-[#DED7C8] bg-[#F3EEE2] text-[#77736C]",
    success: "border-[#16803B] bg-[#DFF3E5] text-[#16803B]",
    warning: "border-[#D97706] bg-[#FFF1CC] text-[#965D00]",
};

const actionStyles = {
    primary:
        "border-2 border-[#221E15] bg-[#FFB801] text-[#221E15] shadow-[2px_2px_0_#221E15] hover:bg-[#F5AE00]",
    secondary:
        "border-2 border-[#221E15] bg-white text-[#221E15] hover:bg-[#F3EEE2]",
};

function Badge({
    label,
    tone = "default",
}: GridCardBadge) {
    return (
        <span
            className={`inline-flex items-center rounded-full border-2 px-3 py-1 text-sm font-semibold ${badgeStyles[tone]}`}
        >
            {label}
        </span>
    );
}

export function GridCard({
    title,
    subtitle,
    description,
    status,
    badges = [],
    metadata,
    actions = [],
    footer,
    children,
    className = "",
}: GridCardProps) {
    return (
        <article
            className={`flex min-w-0 flex-col rounded-[20px] border-[3px] border-[#221E15] bg-white p-6 shadow-[0_7px_0_#221E15] ${className}`}
        >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h2 className="truncate text-xl font-bold text-[#221E15]">
                        {title}
                    </h2>

                    {subtitle && (
                        <p className="mt-1 truncate font-mono text-sm text-[#77736C]">
                            {subtitle}
                        </p>
                    )}
                </div>

                {status && (
                    <Badge
                        label={status.label}
                        tone={status.tone ?? "default"}
                    />
                )}
            </div>

            {/* Description */}
            {description && (
                <p className="mt-4 min-h-12 text-base leading-6 text-[#4F4B45]">
                    {description}
                </p>
            )}

            {children}

            {/* Badges */}
            {badges.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                    {badges.map((badge, index) => (
                        <Badge
                            key={`${badge.label}-${index}`}
                            {...badge}
                        />
                    ))}
                </div>
            )}

            {/* Custom metadata */}
            {metadata && (
                <div className="mt-3">
                    {metadata}
                </div>
            )}

            {/* Footer and actions */}
            {(footer || actions.length > 0) && (
                <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-5">
                    {footer && (
                        <div className="min-w-0 flex-1 text-sm text-[#77736C]">
                            {footer}
                        </div>
                    )}

                    {actions.length > 0 && (
                        <div className="ml-auto flex flex-wrap items-center gap-2">
                            {actions.map((action) => (
                                <button
                                    key={action.id}
                                    type="button"
                                    disabled={action.disabled}
                                    onClick={action.onClick}
                                    className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${actionStyles[
                                        action.variant ?? "secondary"
                                        ]
                                        }`}
                                >
                                    {action.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </article>
    );
}
