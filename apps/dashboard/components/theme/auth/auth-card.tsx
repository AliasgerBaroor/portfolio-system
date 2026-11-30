import type { ReactNode } from "react";
import { Card } from "@workspace/ui/components/card";

export function AuthCard({ children, className = "" }: {
    children: ReactNode;
    className?: string;
}) {
    return <Card className={`w-full p-7 sm:p-10 ${className}`}>{children}</Card>;
}
