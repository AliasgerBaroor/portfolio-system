"use client";

import { useWorkspace } from "@/contexts/workspace-context";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

export default function WorkspaceSidebar() {
    const { activeWorkspace } = useWorkspace();
    const params = useParams<{ workspaceId: string }>();
    const pathname = usePathname();

    const routeWorkspaceId = params.workspaceId;

    const workspaceId =
        routeWorkspaceId && routeWorkspaceId !== "undefined"
            ? routeWorkspaceId
            : activeWorkspace?.id;

    const navigation = [
        {
            label: "Overview",
            href: `/workspaces/${workspaceId}`,
        },
        {
            label: "Applications",
            href: `/workspaces/${workspaceId}/applications`,
            count: activeWorkspace?._count.applications ?? 0,
        },
        {
            label: "Members",
            href: `/workspaces/${workspaceId}/members`,
        },
        {
            label: "Invitations",
            href: `/workspaces/${workspaceId}/invitations`,
        },
        {
            label: "Roles and permissions",
            href: `/workspaces/${workspaceId}/roles`,
        },
    ];

    return (
        <aside className="flex w-[260px] shrink-0 flex-col border-r-2 border-[#221E15] bg-white py-4">
            <div className="px-6">
                <h2 className="text-sm font-bold uppercase tracking-[0.12em]">
                    Workspace
                </h2>
            </div>

            <nav className="flex-1 py-2">
                {navigation.map((item) => {
                    const isActive =
                        item.href === `/workspaces/${workspaceId}`
                            ? pathname === item.href
                            : pathname.startsWith(item.href);

                    return (
                        <Link
                            key={item.label}
                            href={item.href}
                            className={`flex min-h-[52px] items-center justify-between gap-3 px-6 py-3 text-base font-medium transition-colors ${isActive
                                    ? "border-y border-[#221E15] bg-[#FFB801] text-[#221E15]"
                                    : "text-[#221E15] hover:bg-[#F3EEE2]"
                                }`}
                        >
                            <span>{item.label}</span>

                            {item.count !== undefined && (
                                <span className="text-sm text-[#221E15]/65">
                                    {item.count}
                                </span>
                            )}

                            {isActive && <span>›</span>}
                        </Link>
                    );
                })}

                <div className="mt-2 border-t border-[#221E15] px-6 pb-3 pt-4">
                    <p className="text-sm font-bold uppercase tracking-[0.12em]">
                        Management
                    </p>
                </div>

                <Link
                    href="/dashboard/settings"
                    className="flex min-h-[52px] items-center px-6 py-3 text-base font-medium text-[#221E15] hover:bg-[#F3EEE2]"
                >
                    Settings
                </Link>

                <Link
                    href="/dashboard/danger-zone"
                    className="flex min-h-[52px] items-center px-6 py-3 text-base font-medium text-[#F84F2E] hover:bg-[#FFF0EC]"
                >
                    Danger zone
                </Link>
            </nav>
        </aside>
    );
}