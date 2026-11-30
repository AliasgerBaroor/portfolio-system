
"use client";

import { useState } from "react";

import type {
    ApiEnvironment,
    ApplicationCredentialScope,
    CreateApiCredentialPayload,
} from "@/types/api-credentials.types";

interface CreateApiKeyDialogProps {
    environment: ApiEnvironment;
    onClose: () => void;
    onCreate: (payload: CreateApiCredentialPayload) => Promise<void>;
}

const availableScopes: {
    value: ApplicationCredentialScope;
    label: string;
    group: string;
}[] = [
        // Content Models
        { value: "content.models.read", label: "content.models.read", group: "Content Models" },
        { value: "content.models.write", label: "content.models.write", group: "Content Models" },

        // Content Fields
        { value: "content.fields.read", label: "content.fields.read", group: "Content Fields" },
        { value: "content.fields.write", label: "content.fields.write", group: "Content Fields" },

        // Content Entries
        { value: "content.entries.read", label: "content.entries.read", group: "Content Entries" },
        { value: "content.entries.write", label: "content.entries.write", group: "Content Entries" },
        { value: "content.entries.publish", label: "content.entries.publish", group: "Content Entries" },

        // Assets
        { value: "assets.read", label: "assets.read", group: "Assets" },
        { value: "assets.write", label: "assets.write", group: "Assets" },
    ];

const expirationOptions = [
    { value: "never", label: "Never" },
    { value: "7", label: "7 days" },
    { value: "30", label: "30 days" },
    { value: "90", label: "90 days" },
    { value: "365", label: "1 year" },
];

export default function CreateApiKeyDialog({
    environment,
    onClose,
    onCreate,
}: CreateApiKeyDialogProps) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    const [scopes, setScopes] = useState<ApplicationCredentialScope[]>([
        "content.entries.read",
        "assets.read",
    ]);

    const [expiresIn, setExpiresIn] = useState("never");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    function toggleScope(scope: ApplicationCredentialScope) {
        setScopes((current) =>
            current.includes(scope)
                ? current.filter((item) => item !== scope)
                : [...current, scope]
        );
    }

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();
        setError("");

        const trimmedName = name.trim();
        const trimmedDescription = description.trim();

        if (trimmedName.length < 2 || trimmedName.length > 50) {
            setError("Name must be between 2 and 50 characters.");
            return;
        }

        if (scopes.length === 0 || scopes.length > 9) {
            setError("Select between 1 and 9 permission scopes.");
            return;
        }

        const expiresAt =
            expiresIn === "never"
                ? null
                : new Date(
                    Date.now() + Number(expiresIn) * 24 * 60 * 60 * 1000
                ).toISOString();

        const payload: CreateApiCredentialPayload = {
            name: trimmedName,
            description: trimmedDescription || null,
            scopes,
            expiresAt,
        };

        try {
            setSubmitting(true);
            await onCreate(payload);
            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to create API key. Please try again."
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
                aria-labelledby="create-api-key-title"
                className="w-full max-w-xl rounded-xl border-2 border-[#221E15] bg-white shadow-[6px_6px_0_#221E15]"
            >
                <form onSubmit={handleSubmit}>
                    <header className="flex items-center justify-between border-b-2 border-[#221E15] px-6 py-5">
                        <div>
                            <h2
                                id="create-api-key-title"
                                className="text-xl font-semibold text-[#221E15]"
                            >
                                Create API key
                            </h2>
                            <p className="mt-1 text-sm text-[#221E15]/60">
                                For the {environment.name} environment.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            aria-label="Close dialog"
                            className="text-2xl text-[#221E15]/60 hover:text-[#221E15] disabled:opacity-40"
                        >
                            ×
                        </button>
                    </header>

                    <div className="space-y-5 px-6 py-6">
                        <div>
                            <label
                                htmlFor="api-key-name"
                                className="mb-2 block text-sm font-semibold text-[#221E15]"
                            >
                                Name <span className="text-[#F84F2E]">*</span>
                            </label>

                            <input
                                id="api-key-name"
                                autoFocus
                                required
                                minLength={2}
                                maxLength={50}
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="Website reader"
                                className="w-full rounded-md border border-[#221E15]/30 px-3 py-2.5 text-sm text-[#221E15] outline-none placeholder:text-[#221E15]/35 focus:border-[#221E15] focus:ring-2 focus:ring-[#FFB801]/40"
                            />
                        </div>

                        <fieldset>
                            <legend className="mb-3 text-sm font-semibold text-[#221E15]">
                                Scopes
                            </legend>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {availableScopes.map((scope) => {
                                    const checked = scopes.includes(scope.value);

                                    return (
                                        <label
                                            key={scope.value}
                                            className={`flex cursor-pointer items-center gap-3 rounded-md border px-3 py-3 transition-all ${checked
                                                    ? "border-[#221E15] bg-[#FFB801]/15"
                                                    : "border-[#DED7C8] bg-white hover:border-[#221E15] hover:bg-[#F3EEE2]"
                                                }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleScope(scope.value)}
                                                className="sr-only"
                                            />

                                            <span
                                                aria-hidden="true"
                                                className={`flex size-5 shrink-0 items-center justify-center rounded-[4px] border-2 ${checked
                                                        ? "border-[#221E15] bg-[#FFB801]"
                                                        : "border-[#A69C8A] bg-white"
                                                    }`}
                                            >
                                                {checked && (
                                                    <svg
                                                        viewBox="0 0 16 16"
                                                        fill="none"
                                                        className="size-3.5"
                                                    >
                                                        <path
                                                            d="M3 8L6.5 11.5L13 4.5"
                                                            stroke="#221E15"
                                                            strokeWidth="2"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        />
                                                    </svg>
                                                )}
                                            </span>

                                            <span className="font-mono text-sm text-[#221E15]">
                                                {scope.label}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>

                        <div>
                            <label
                                htmlFor="api-key-expiration"
                                className="mb-2 block text-sm font-semibold text-[#221E15]"
                            >
                                Expires
                            </label>

                            <select
                                id="api-key-expiration"
                                value={expiresIn}
                                onChange={(event) => setExpiresIn(event.target.value)}
                                className="w-full rounded-md border border-[#221E15]/30 bg-white px-3 py-2.5 text-sm text-[#221E15] outline-none focus:border-[#221E15] focus:ring-2 focus:ring-[#FFB801]/40"
                            >
                                {expirationOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="api-key-description"
                                className="mb-2 block text-sm font-semibold text-[#221E15]"
                            >
                                Description
                                <span className="ml-1 font-normal text-[#221E15]/50">
                                    (optional)
                                </span>
                            </label>

                            <input
                                id="api-key-description"
                                value={description}
                                maxLength={500}
                                onChange={(event) => setDescription(event.target.value)}
                                placeholder="Optional"
                                className="w-full rounded-md border border-[#221E15]/30 px-3 py-2.5 text-sm text-[#221E15] outline-none placeholder:text-[#221E15]/35 focus:border-[#221E15] focus:ring-2 focus:ring-[#FFB801]/40"
                            />
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="rounded-md border border-[#F84F2E]/30 bg-[#FFF0EC] px-3 py-2.5 text-sm text-[#C63820]"
                            >
                                {error}
                            </div>
                        )}
                    </div>

                    <footer className="flex justify-end gap-3 border-t border-[#221E15]/15 px-6 py-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="rounded-md border border-[#221E15]/30 px-4 py-2 text-sm font-medium text-[#221E15] hover:bg-[#F3EEE2] disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={
                                submitting ||
                                name.trim().length < 2 ||
                                name.trim().length > 50 ||
                                scopes.length === 0 ||
                                scopes.length > 9
                            }
                            className="rounded-md border-2 border-[#221E15] bg-[#FFB801] px-5 py-2 text-sm font-semibold text-[#221E15] shadow-[2px_2px_0_#221E15] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {submitting ? "Creating..." : "Create key"}
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    );
}
