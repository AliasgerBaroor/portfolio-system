
import type { ReactNode } from "react";

export type ToastVariant =
    | "success"
    | "error"
    | "warning"
    | "info";

export interface ToastProps {
    variant: ToastVariant;
    title?: string;
    message: string;
    onClose?: () => void;
    action?: ReactNode;
}

const variantStyles: Record<ToastVariant, {
    border: string;
    background: string;
    icon: string;
    symbol: string;
}> = {
    success: {
        border: "border-emerald-600",
        background: "bg-emerald-50",
        icon: "text-emerald-700",
        symbol: "✓",
    },
    error: {
        border: "border-red-600",
        background: "bg-red-50",
        icon: "text-red-700",
        symbol: "!",
    },
    warning: {
        border: "border-amber-500",
        background: "bg-amber-50",
        icon: "text-amber-700",
        symbol: "!",
    },
    info: {
        border: "border-blue-400",
        background: "bg-blue-50",
        icon: "text-blue-400",
        symbol: "i",
    },
};

export function Toast({
    variant,
    title,
    message,
    onClose,
    action,
}: ToastProps) {
    const styles = variantStyles[variant];

    return (
        <div
            role={variant === "error" ? "alert" : "status"}
            aria-live={variant === "error" ? "assertive" : "polite"}
            className={`flex w-full max-w-[420px] items-start gap-3 rounded-md border-2 p-4 shadow-[3px_3px_0_#60A5FA] ${styles.border} ${styles.background}`}
        >
            <span
                aria-hidden="true"
                className={`flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-current text-sm font-bold ${styles.icon}`}
            >
                {styles.symbol}
            </span>

            <div className="min-w-0 flex-1">
                {title && (
                    <p className="text-sm font-bold text-[#221E15]">
                        {title}
                    </p>
                )}

                <p className="mt-0.5 text-sm leading-5 text-[#4F4B45]">
                    {message}
                </p>

                {action && (
                    <div className="mt-3">
                        {action}
                    </div>
                )}
            </div>

            {onClose && (
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Dismiss notification"
                    className="shrink-0 text-lg font-bold leading-none text-[#77736C] hover:text-[#221E15]"
                >
                    ×
                </button>
            )}
        </div>
    );
}
