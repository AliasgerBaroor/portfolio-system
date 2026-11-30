import type { ReactNode } from "react";

export function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <main className="relative flex min-h-svh items-center justify-center overflow-hidden px-4 py-10">
            <div
                aria-hidden="true"
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: "url('/images/auth/login-bg.webp')" }}
            />
            <div className="relative z-10 w-full max-w-xl">
                {children}
            </div>
        </main>
    );
}
