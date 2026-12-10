import type { ReactNode } from "react";
import { cn } from "../lib/utils";

interface ContentPanelProps {
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    className?: string;
    compact?: boolean;
}

export function ContentPanel({
    title,
    description,
    children,
    className,
    compact = false,
}: ContentPanelProps) {
    return (
        <div
            className={cn(
                "rounded-xl border-2 border-dashed border-[#221E15]/40",
                "bg-white text-center",
                compact ? "px-3 py-7" : "px-6 py-16",
                className
            )}
        >
            <h2
                className={cn(
                    "font-bold text-[#221E15]",
                    compact ? "text-base" : "text-xl"
                )}
            >
                {title}
            </h2>

            {description && (
                <div
                    className={cn(
                        "mt-2 text-[#77736C]",
                        compact ? "text-xs" : "text-sm"
                    )}
                >
                    {description}
                </div>
            )}

            {children}
        </div>
    );
}