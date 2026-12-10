
"use client";

import { useMemo, useState } from "react";
import api from "@/lib/api";
import { useRouter } from "next/navigation";

type ApplicationType =
    | "WEBSITE"
    | "PORTFOLIO"
    | "WEB_APP"
    | "MOBILE_APP"
    | "INTERNAL_TOOL"
    | "OTHER";

type IntegrationMode = "MANAGED" | "EXTERNAL";

interface CreateApplicationDialogProps {
    workspaceId: string;
    onClose: () => void;
    onCreated: () => Promise<void> | void;
}

function createSlugPreview(value: string) {
    return (
        value
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "application"
    );
}

const applicationTypes: {
    value: ApplicationType;
    label: string;
}[] = [
        { value: "WEBSITE", label: "Website" },
        { value: "PORTFOLIO", label: "Portfolio" },
        { value: "WEB_APP", label: "Web application" },
        { value: "MOBILE_APP", label: "Mobile application" },
        { value: "INTERNAL_TOOL", label: "Internal tool" },
        { value: "OTHER", label: "Other" },
    ];

const integrationModes: {
    value: IntegrationMode;
    label: string;
    description: string;
}[] = [
        {
            value: "MANAGED",
            label: "Managed",
            description:
                "Manage application content through the Logifex Content Engine.",
        },
        {
            value: "EXTERNAL",
            label: "External",
            description:
                "Connect your own application and retrieve content through the API.",
        },
    ];

export default function CreateApplicationDialog({
    workspaceId,
    onClose,
    onCreated,
}: CreateApplicationDialogProps) {
    const router = useRouter();

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [type, setType] = useState<ApplicationType>("PORTFOLIO");
    const [integrationMode, setIntegrationMode] =
        useState<IntegrationMode>("MANAGED");

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const slugPreview = useMemo(
        () => createSlugPreview(name),
        [name]
    );

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();
        setError("");

        if (name.trim().length < 2) {
            setError("Application name must be at least 2 characters.");
            return;
        }

        if (name.trim().length > 80) {
            setError("Application name cannot exceed 80 characters.");
            return;
        }

        try {
            setSubmitting(true);

            const { data } = await api.post(
                `/workspaces/${workspaceId}/applications`,
                {
                    name: name.trim(),
                    description: description.trim() || undefined,
                    type,
                    integrationMode,
                }
            );

            await onCreated();
            onClose();
            router.push(`/workspaces/${workspaceId}/applications/${data.applicationId}`);
        } catch (err: any) {
            const response = err?.response?.data;

            setError(
                response?.message ||
                "Unable to create application. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !submitting
                ) {
                    onClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-application-title"
                className="w-full max-w-xl rounded-xl border-2 border-[#221E15] bg-white shadow-[6px_6px_0_#221E15]"
            >
                <form onSubmit={handleSubmit}>
                    {/* Header */}
                    <header className="flex items-center justify-between border-b-2 border-[#221E15] px-6 py-5">
                        <div>
                            <h2
                                id="create-application-title"
                                className="text-xl font-semibold text-[#221E15]"
                            >
                                Create application
                            </h2>

                            <p className="mt-1 text-sm text-[#221E15]/60">
                                Add an application to your workspace.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            aria-label="Close dialog"
                            className="text-2xl text-[#221E15]/60 transition-colors hover:text-[#221E15] disabled:opacity-40"
                        >
                            ×
                        </button>
                    </header>

                    {/* Form fields */}
                    <div className="space-y-5 px-6 py-6">
                        {/* Application name */}
                        <div>
                            <label
                                htmlFor="application-name"
                                className="mb-2 block text-sm font-semibold text-[#221E15]"
                            >
                                Application name *
                            </label>

                            <input
                                id="application-name"
                                autoFocus
                                required
                                minLength={2}
                                maxLength={80}
                                value={name}
                                onChange={(event) =>
                                    setName(event.target.value)
                                }
                                placeholder="e.g. Logifex Portfolio"
                                className="w-full rounded-md border border-[#221E15]/30 px-3 py-2.5 text-sm text-[#221E15] outline-none transition-all placeholder:text-[#221E15]/35 focus:border-[#221E15] focus:ring-2 focus:ring-[#FFB801]/40"
                            />
                        </div>

                        {/* Slug preview */}
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-[#221E15]">
                                Application slug
                            </label>

                            <div className="rounded-md border border-[#221E15]/20 bg-[#F3EEE2] px-3 py-2.5 font-mono text-sm text-[#221E15]/75">
                                {slugPreview}
                            </div>

                            <p className="mt-1 text-xs text-[#221E15]/55">
                                Generated automatically and made unique
                                within this workspace.
                            </p>
                        </div>

                        {/* Application type */}
                        <div>
                            <label
                                htmlFor="application-type"
                                className="mb-2 block text-sm font-semibold text-[#221E15]"
                            >
                                Application type *
                            </label>

                            <select
                                id="application-type"
                                value={type}
                                onChange={(event) =>
                                    setType(
                                        event.target.value as ApplicationType
                                    )
                                }
                                className="w-full rounded-md border border-[#221E15]/30 bg-white px-3 py-2.5 text-sm text-[#221E15] outline-none transition-colors focus:border-[#221E15] focus:ring-2 focus:ring-[#FFB801]/40"
                            >
                                {applicationTypes.map((item) => (
                                    <option
                                        key={item.value}
                                        value={item.value}
                                    >
                                        {item.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Integration mode */}
                        <fieldset>
                            <legend className="mb-3 text-sm font-semibold text-[#221E15]">
                                Integration mode *
                            </legend>

                            <div className="flex flex-col gap-3">
                                {integrationModes.map((item) => {
                                    const isActive =
                                        integrationMode === item.value;

                                    return (
                                        <label
                                            key={item.value}
                                            className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-4 transition-all ${isActive
                                                    ? "border-[#221E15] bg-[#FFB801]/20 shadow-[2px_2px_0_#221E15]"
                                                    : "border-[#E6E0D3] bg-white hover:border-[#221E15] hover:bg-[#F3EEE2]"
                                                }`}
                                        >
                                            <input
                                                type="radio"
                                                name="integrationMode"
                                                value={item.value}
                                                checked={isActive}
                                                onChange={() =>
                                                    setIntegrationMode(
                                                        item.value
                                                    )
                                                }
                                                className="mt-1 size-4 shrink-0 accent-[#221E15]"
                                            />

                                            <span className="flex min-w-0 flex-col gap-1">
                                                <span className="text-sm font-semibold text-[#221E15]">
                                                    {item.label}
                                                </span>

                                                <span className="text-xs leading-5 text-[#221E15]/65">
                                                    {item.description}
                                                </span>
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>

                        {/* Description */}
                        <div>
                            <label
                                htmlFor="application-description"
                                className="mb-2 block text-sm font-semibold text-[#221E15]"
                            >
                                Description
                                <span className="ml-1 font-normal text-[#221E15]/50">
                                    (optional)
                                </span>
                            </label>

                            <textarea
                                id="application-description"
                                rows={3}
                                maxLength={500}
                                value={description}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                                placeholder="What is this application used for?"
                                className="w-full resize-none rounded-md border border-[#221E15]/30 px-3 py-2.5 text-sm text-[#221E15] outline-none transition-all placeholder:text-[#221E15]/35 focus:border-[#221E15] focus:ring-2 focus:ring-[#FFB801]/40"
                            />

                            <p className="mt-1 text-right text-xs text-[#221E15]/45">
                                {description.length}/500
                            </p>
                        </div>

                        {/* Error */}
                        {error && (
                            <div
                                role="alert"
                                className="rounded-md border border-[#F84F2E]/30 bg-[#FFF0EC] px-3 py-2.5 text-sm text-[#C63820]"
                            >
                                {error}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <footer className="flex justify-end gap-3 border-t border-[#221E15]/15 px-6 py-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="rounded-md border border-[#221E15]/30 px-4 py-2 text-sm font-medium text-[#221E15] transition-colors hover:bg-[#F3EEE2] disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={
                                submitting ||
                                name.trim().length < 2 ||
                                name.trim().length > 80
                            }
                            className="rounded-md border-2 border-[#221E15] bg-[#FFB801] px-5 py-2 text-sm font-semibold text-[#221E15] shadow-[2px_2px_0_#221E15] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {submitting
                                ? "Creating..."
                                : "Create application"}
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    );
}
