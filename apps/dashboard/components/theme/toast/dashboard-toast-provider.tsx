
"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    Toast,
    type ToastVariant,
} from "@workspace/ui/components/toast";

interface ToastOptions {
    title?: string;
    message: string;
    duration?: number;
}

interface DashboardToastItem extends ToastOptions {
    id: string;
    variant: ToastVariant;
}

interface DashboardToastContextValue {
    success: (message: string, options?: Partial<ToastOptions>) => void;
    error: (message: string, options?: Partial<ToastOptions>) => void;
    warning: (message: string, options?: Partial<ToastOptions>) => void;
    info: (message: string, options?: Partial<ToastOptions>) => void;
    dismiss: (id: string) => void;
}

const ToastContext =
    createContext<DashboardToastContextValue | null>(null);

const DEFAULT_DURATION = 4000;

export function DashboardToastProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [toasts, setToasts] = useState<DashboardToastItem[]>([]);
    const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(
        new Map()
    );

    const dismiss = useCallback((id: string) => {
        const timer = timers.current.get(id);

        if (timer) {
            clearTimeout(timer);
            timers.current.delete(id);
        }

        setToasts((current) =>
            current.filter((toast) => toast.id !== id)
        );
    }, []);

    const show = useCallback((
        variant: ToastVariant,
        message: string,
        options?: Partial<ToastOptions>
    ) => {
        const id = crypto.randomUUID();

        const duration =
            options?.duration ?? DEFAULT_DURATION;

        const item: DashboardToastItem = {
            id,
            variant,
            title: options?.title,
            message,
            duration,
        };

        setToasts((current) => [...current, item]);

        if (duration > 0) {
            const timer = setTimeout(() => {
                dismiss(id);
            }, duration);

            timers.current.set(id, timer);
        }
    }, [dismiss]);

    const success = useCallback(
        (message: string, options?: Partial<ToastOptions>) =>
            show("success", message, options),
        [show]
    );

    const error = useCallback(
        (message: string, options?: Partial<ToastOptions>) =>
            show("error", message, options),
        [show]
    );

    const warning = useCallback(
        (message: string, options?: Partial<ToastOptions>) =>
            show("warning", message, options),
        [show]
    );

    const info = useCallback(
        (message: string, options?: Partial<ToastOptions>) =>
            show("info", message, options),
        [show]
    );

    useEffect(() => {
        return () => {
            timers.current.forEach(clearTimeout);
            timers.current.clear();
        };
    }, []);

    return (
        <ToastContext.Provider
            value={{
                success,
                error,
                warning,
                info,
                dismiss,
            }}
        >
            {children}

            <div
                className="pointer-events-none fixed right-5 top-5 z-[100] flex w-[calc(100%-40px)] max-w-[420px] flex-col gap-3"
                aria-label="Notifications"
            >
                {toasts.map((toast) => (
                    <div
                        key={toast.id}
                        className="pointer-events-auto"
                    >
                        <Toast
                            variant={toast.variant}
                            title={toast.title}
                            message={toast.message}
                            onClose={() => dismiss(toast.id)}
                        />
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useDashboardToast() {
    const context = useContext(ToastContext);

    if (!context) {
        throw new Error(
            "useDashboardToast must be used inside DashboardToastProvider."
        );
    }

    return context;
}
