import WorkspaceLayoutShell from "./workspace-layout-shell";


export default function WorkspaceLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <WorkspaceLayoutShell>
            {children}
        </WorkspaceLayoutShell>
    );
}
