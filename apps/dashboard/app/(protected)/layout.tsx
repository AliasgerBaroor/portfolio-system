
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import ProtectedShell from "@/components/protected-shell";
import { WorkspaceProvider } from "@/contexts/workspace-context";
import QueryProvider from "@/providers/query-provider";
import { DashboardToastProvider } from "@/components/theme/toast/dashboard-toast-provider";
export default function ProtectedLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <ProtectedRoute>
            <QueryProvider>
            <WorkspaceProvider>
                <DashboardToastProvider>
                <ProtectedShell>
                    {children}
                </ProtectedShell>
                </DashboardToastProvider>
            </WorkspaceProvider>
            </QueryProvider>
        </ProtectedRoute>
    );
}
