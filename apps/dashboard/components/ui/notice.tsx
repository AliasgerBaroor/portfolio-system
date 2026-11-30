
import type { ReactNode } from "react";

interface NoticeProps {
    children: ReactNode;
    className?: string;
}

export default function Notice({
    children,
    className = "",
}: NoticeProps) {
    return (
        <div
            role="note"
            className={`mb-6 rounded-md border-2 border-[#D97706] bg-[#FFF1CC] px-5 py-4 text-[18px] leading-6 text-[#221E15] ${className}`}
        >
            {children}
        </div>
    );
}
