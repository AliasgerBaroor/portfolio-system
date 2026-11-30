
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import {
    ArrowLeftIcon,
    PlusIcon,
    Loader2Icon,
} from "lucide-react";
import { toast } from "sonner";

import { useWorkspace } from "@/contexts/workspace-context";
import { useCreateWorkspace } from "@/lib/queries/workspaces/workspace.queries";

interface ApiErrorResponse {
    message?: string;
    errors?: {
        fieldErrors?: Record<string, string[] | undefined>;
    };
}

export default function CreateWorkspacePage() {
    const router = useRouter();

    const { setActiveWorkspaceId } = useWorkspace();

    const createWorkspaceMutation = useCreateWorkspace();

    const loading = createWorkspaceMutation.isPending;

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    const [errors, setErrors] = useState<{
        name?: string;
        description?: string;
    }>({});

    const initials = name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0]?.toUpperCase())
        .join("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (createWorkspaceMutation.isPending) return;

        setErrors({});

        if (name.trim().length < 2) {
            setErrors({
                name: "Workspace name must be at least 2 characters.",
            });
            return;
        }

        try {
            const createdWorkspace = await createWorkspaceMutation.mutateAsync({
                name: name.trim(),
                ...(description.trim()
                    ? { description: description.trim() }
                    : {}),
            });

            // Make the newly created workspace active.
            setActiveWorkspaceId(createdWorkspace.id);

            toast.success("Workspace created successfully!");

            router.replace(`/workspaces/${createdWorkspace.id}`);
        } catch (error) {
            if (axios.isAxiosError<ApiErrorResponse>(error)) {
                const response = error.response?.data;

                if (response?.errors?.fieldErrors) {
                    const fieldErrors = response.errors.fieldErrors;

                    setErrors({
                        name: fieldErrors.name?.[0],
                        description: fieldErrors.description?.[0],
                    });
                }

                toast.error(
                    response?.message || "Failed to create workspace."
                );
            } else {
                toast.error(
                    error instanceof Error
                        ? error.message
                        : "Something went wrong. Please try again."
                );
            }
        }
    }

    return (
        <main className="min-h-full bg-[#F3EEE2] p-6 md:p-10">
            <div className="mx-auto w-full max-w-[600px]">

                <button
                    type="button"
                    onClick={() => router.back()}
                    className="mb-6 flex items-center gap-2 text-sm font-medium text-[#77736C] transition-colors hover:text-[#221E15]"
                >
                    <ArrowLeftIcon className="size-4" />
                    Back to workspaces
                </button>

                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-[#221E15]">
                        Create workspace
                    </h1>

                    <p className="mt-2 text-sm text-[#77736C]">
                        Create a workspace for your projects, team or clients.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="rounded-[22px] border-2 border-[#221E15] bg-white p-5 shadow-[0_7px_0_#221E15]"
                >
                    <h2 className="mb-5 text-xs font-bold uppercase tracking-[0.12em] text-[#77736C]">
                        Workspace details
                    </h2>

                    {/* Workspace preview */}
                    <div className="mb-6 flex items-center gap-4 rounded-xl bg-[#F3EEE2] p-4">
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border-2 border-[#221E15] bg-[#FFB801] text-lg font-bold text-[#221E15]">
                            {initials || "+"}
                        </div>

                        <div className="min-w-0">
                            <p className="truncate font-semibold text-[#221E15]">
                                {name || "Your workspace"}
                            </p>

                            <p className="text-sm text-[#77736C]">
                                Workspace preview
                            </p>
                        </div>
                    </div>

                    {/* Workspace name */}
                    <div className="mb-5">
                        <label
                            htmlFor="workspace-name"
                            className="mb-2 block text-sm font-semibold text-[#221E15]"
                        >
                            Workspace name
                            <span className="ml-1 text-[#F84F2E]">*</span>
                        </label>

                        <input
                            id="workspace-name"
                            value={name}
                            onChange={(event) => {
                                setName(event.target.value);

                                setErrors((prev) => ({
                                    ...prev,
                                    name: undefined,
                                }));
                            }}
                            placeholder="e.g. Logifex Studio"
                            required
                            minLength={2}
                            maxLength={80}
                            className="h-11 w-full rounded-xl border-2 border-[#E6E0D3] bg-[#F3EEE2] px-3 text-sm text-[#221E15] outline-none transition-colors placeholder:text-[#77736C]/70 focus:border-[#221E15]"
                        />

                        {errors.name && (
                            <p className="mt-1.5 text-xs text-[#F84F2E]">
                                {errors.name}
                            </p>
                        )}
                    </div>

                    {/* Description */}
                    <div className="mb-6">
                        <label
                            htmlFor="workspace-description"
                            className="mb-2 block text-sm font-semibold text-[#221E15]"
                        >
                            Description

                            <span className="ml-2 text-xs font-normal text-[#77736C]">
                                Optional
                            </span>
                        </label>

                        <textarea
                            id="workspace-description"
                            value={description}
                            onChange={(event) => {
                                setDescription(event.target.value);

                                setErrors((prev) => ({
                                    ...prev,
                                    description: undefined,
                                }));
                            }}
                            placeholder="What will this workspace be used for?"
                            rows={3}
                            maxLength={500}
                            className="w-full resize-none rounded-xl border-2 border-[#E6E0D3] bg-[#F3EEE2] px-3 py-3 text-sm text-[#221E15] outline-none transition-colors placeholder:text-[#77736C]/70 focus:border-[#221E15]"
                        />

                        {errors.description && (
                            <p className="mt-1.5 text-xs text-[#F84F2E]">
                                {errors.description}
                            </p>
                        )}
                    </div>

                    <div className="mb-5 border-t-2 border-[#E6E0D3]" />

                    <div className="flex flex-wrap items-center justify-end gap-3">
                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => router.back()}
                            className="rounded-full border-2 border-[#221E15] px-5 py-2.5 text-sm font-semibold text-[#221E15] transition-colors hover:bg-[#F3EEE2] disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={loading || name.trim().length < 2}
                            className="flex items-center gap-2 rounded-full border-2 border-[#221E15] bg-[#FFB801] px-5 py-2.5 text-sm font-semibold text-[#221E15] shadow-[0_2px_0_#221E15] transition-colors hover:bg-[#F5AE00] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {loading ? (
                                <>
                                    <Loader2Icon className="size-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <PlusIcon className="size-4" />
                                    Create workspace
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </main>
    );
}
