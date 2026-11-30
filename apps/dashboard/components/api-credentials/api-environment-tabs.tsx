
"use client";

import type { ApiEnvironment } from "@/types/api-credentials.types";

interface ApiEnvironmentTabsProps {
    environments: ApiEnvironment[];
    value: string;
    onChange: (environmentId: string) => void;
}

export default function ApiEnvironmentTabs({
    environments,
    value,
    onChange,
}: ApiEnvironmentTabsProps) {
    const availableEnvironments = environments.filter(
        (environment) => environment.status === "ACTIVE"
    );

    return (
        <div className="flex flex-wrap items-center gap-2">
            {availableEnvironments.map((environment) => {
                const active = value === environment.id;

                return (
                    <button
                        key={environment.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(environment.id)}
                        className={`rounded-t-lg border-2 border-b-0 border-[#221E15] px-6 py-3 text-sm font-semibold transition-colors ${active
                                ? "bg-[#FFB801] text-[#221E15]"
                                : "bg-white text-[#77736C] hover:bg-[#F3EEE2]"
                            }`}
                    >
                        {environment.name}
                    </button>
                );
            })}
        </div>
    );
}
