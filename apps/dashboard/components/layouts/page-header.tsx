
import Link from "next/link";
import type { ReactNode } from "react";

interface BreadcrumbItem {
    label: string;
    href?: string;
}

interface PageHeaderProps {
    breadcrumbs?: BreadcrumbItem[];
    title: string;
    description?: string;
    actions?: ReactNode;
}

export default function PageHeader({
    breadcrumbs = [],
    title,
    description,
    actions,
}: PageHeaderProps) {
    return (
        <header className="mb-6 flex flex-wrap items-end justify-between gap-5">
            <div>
                {breadcrumbs.length > 0 && (
                    <nav
                        className="mb-2 flex items-center gap-2 text-sm text-[#77736C]"
                        aria-label="Breadcrumb"
                    >
                        {breadcrumbs.map((item, index) => (
                            <div
                                key={`${item.label}-${index}`}
                                className="flex items-center gap-2"
                            >
                                {index > 0 && <span>›</span>}

                                {item.href ? (
                                    <Link
                                        href={item.href}
                                        className="hover:text-[#221E15]"
                                    >
                                        {item.label}
                                    </Link>
                                ) : (
                                    <span
                                        className={
                                            index === breadcrumbs.length - 1
                                                ? "font-medium text-[#221E15]"
                                                : ""
                                        }
                                    >
                                        {item.label}
                                    </span>
                                )}
                            </div>
                        ))}
                    </nav>
                )}

                <h1 className="text-4xl font-bold tracking-tight text-[#221E15]">
                    {title}
                </h1>

                {description && (
                    <p className="mt-2 text-lg text-[#77736C]">
                        {description}
                    </p>
                )}
            </div>

            {actions && (
                <div className="flex flex-wrap items-center gap-3">
                    {actions}
                </div>
            )}
        </header>
    );
}
