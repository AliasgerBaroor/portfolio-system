
"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

import { useWorkspace } from "@/contexts/workspace-context";

const applicationTypeLabels: Record<string, string> = {
    WEBSITE: "Website",
    PORTFOLIO: "Portfolio",
    WEB_APP: "Web application",
    MOBILE_APP: "Mobile application",
    INTERNAL_TOOL: "Internal tool",
    OTHER: "Other",
};

export default function ApplicationSidebar() {
    const params = useParams<{
        workspaceId: string;
        applicationId: string;
    }>();

    const pathname = usePathname();

    const { applications } = useWorkspace();

    const { workspaceId, applicationId } = params;

    const application = applications.find(
        (item) => item.id === applicationId
    );

    const basePath =
        `/workspaces/${workspaceId}/applications/${applicationId}`;

    const navigation = [
        {
            label: "Overview",
            href: basePath,
        },
        {
            label: "Content models",
            href: `${basePath}/content-models`,
        },
        {
            label: "Entries",
            href: `${basePath}/entries`,
        },
        {
            label: "Assets",
            href: `${basePath}/assets`,
        },
        {
            label: "Environments",
            href: `${basePath}/environments`,
        },
        {
            label: "API credentials",
            href: `${basePath}/credentials`,
        },
    ];

    const isActive = (href: string) => {
        if (href === basePath) {
            return pathname === href;
        }

        return pathname === href || pathname.startsWith(`${href}/`);
    };

    const applicationType = application
        ? applicationTypeLabels[application.type] ?? application.type
        : null;

    const integrationMode = application?.integrationMode
        ? application.integrationMode === "MANAGED"
            ? "Managed"
            : "External"
        : null;
    
    return (
        <aside className="flex w-[260px] shrink-0 flex-col border-r-2 border-[#221E15] bg-white py-4">
            {/* Back to applications */}
            <Link
                href={`/workspaces/${workspaceId}/applications`}
                className="flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#77736C] transition-colors hover:text-[#221E15]"
            >
                <span aria-hidden="true">←</span>
                <span>All applications</span>
            </Link>

            {/* Current application */}
            <div className="border-b border-[#221E15] px-6 pb-5 pt-2">
                <h2 className="truncate text-base font-bold text-[#221E15]">
                    {application?.name ?? "Application"}
                </h2>

                <p className="mt-1 text-xs text-[#77736C]">
                    {applicationType && integrationMode
                        ? `${applicationType} · ${integrationMode}`
                        : "Loading application..."}
                </p>
            </div>

            <nav className="flex-1 py-3">
                {/* Application navigation */}
                <div className="mb-2 px-6 pb-2">
                    <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#77736C]">
                        Application
                    </p>
                </div>

                {navigation.map((item) => {
                    const active = isActive(item.href);

                    return (
                        <Link
                            key={item.label}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={`flex min-h-[50px] items-center justify-between gap-3 px-6 py-3 text-base font-medium transition-colors ${active
                                    ? "border-y border-[#221E15] bg-[#FFB801] text-[#221E15]"
                                    : "text-[#221E15] hover:bg-[#F3EEE2]"
                                }`}
                        >
                            <span>{item.label}</span>

                            {active && <span>›</span>}
                        </Link>
                    );
                })}

                {/* Management */}
                <div className="mt-3 border-t border-[#221E15] px-6 pb-3 pt-4">
                    <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#77736C]">
                        Management
                    </p>
                </div>

                <Link
                    href={`${basePath}/settings`}
                    aria-current={
                        isActive(`${basePath}/settings`) ? "page" : undefined
                    }
                    className={`flex min-h-[50px] items-center justify-between px-6 py-3 text-base font-medium transition-colors ${isActive(`${basePath}/settings`)
                            ? "border-y border-[#221E15] bg-[#FFB801] text-[#221E15]"
                            : "text-[#221E15] hover:bg-[#F3EEE2]"
                        }`}
                >
                    <span>Application settings</span>

                    {isActive(`${basePath}/settings`) && <span>›</span>}
                </Link>
            </nav>
        </aside>
    );
}
