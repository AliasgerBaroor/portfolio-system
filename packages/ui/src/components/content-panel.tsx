import type { ReactNode } from "react";
import { cn } from "../lib/utils";

interface ContentPanelProps {
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    className?: string;
}

export function ContentPanel({
    title,
    description,
    children,
    className,
}: ContentPanelProps) {
    return (
        <div
            className={cn(
                "rounded-xl border-2 border-dashed border-[#221E15]/40",
                "bg-white px-6 py-16 text-center",
                className
            )}
        >
            <h2 className="text-xl font-bold text-[#221E15]">
                {title}
            </h2>

            {description && (
                <div className="mt-2 text-sm text-[#77736C]">
                    {description}
                </div>
            )}

            {children}
        </div>
    );
}