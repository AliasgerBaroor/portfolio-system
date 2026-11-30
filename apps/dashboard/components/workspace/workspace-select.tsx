
"use client";

import { useRouter } from "next/navigation";
import { Popover } from "@base-ui/react/popover";
import {
    CheckIcon,
    PlusIcon,
    ChevronRightIcon,
} from "lucide-react";
import { useState } from "react";
import { useWorkspace } from "@/contexts/workspace-context";
import { Workspace } from "@/types/workspace.types";

function getInitials(name: string) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
}

function getRole(workspace: Workspace) {
    return workspace.membership?.role.name ?? "Member";
}

export function WorkspaceSelect() {
    const router = useRouter();
    const [open, setOpen] = useState(false);

    const {
        workspaces,
        activeWorkspace,
        setActiveWorkspaceId,
        loading,
        error,
    } = useWorkspace();

    return (
        <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger
                disabled={loading || !activeWorkspace}
                className="flex w-max shrink-0 flex-nowrap items-center gap-2 whitespace-nowrap rounded-full border border-[#221E15] bg-[#FFB801] px-3 py-1.5 text-sm font-medium text-[#221E15] shadow-[0_2px_0_#221E15] transition-colors hover:bg-[#F5AE00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#221E15] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
                <span className="flex items-center gap-2">
                    <span className="rounded-[6px] border border-[#221E15] bg-white px-1 py-[1px]">
                        {activeWorkspace
                            ? getInitials(activeWorkspace.name)
                            : "..."}
                    </span>

                    <span className="whitespace-nowrap">
                        {loading
                            ? "Loading workspaces..."
                            : activeWorkspace?.name ?? "No workspace"}
                    </span>
                </span>

                <ChevronRightIcon className="size-4 rotate-90" />
            </Popover.Trigger>

            <Popover.Portal>
                <Popover.Positioner
                    side="bottom"
                    align="start"
                    sideOffset={14}
                    className="z-50 outline-none"
                >
                    <Popover.Popup className="w-[360px] max-w-[calc(100vw-24px)] rounded-[18px] border-2 border-[#221E15] bg-white p-2.5 shadow-[0_5px_0_#221E15] outline-none">
                        <h6 className="px-2 pb-2 pt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#77736C]">
                            Your workspaces
                        </h6>

                        <div className="flex flex-col gap-0.5">
                            {workspaces.map((workspace) => {
                                const isActive =
                                    activeWorkspace?.id === workspace.id;

                                return (
                                    <button
                                        key={workspace.id}
                                        type="button"
                                        onClick={() => {
                                            setActiveWorkspaceId(workspace.id);
                                            setOpen(false);

                                            router.push(`/workspaces/${workspace.id}/applications`);
                                        }}
                                        className={`flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left transition-colors ${isActive
                                                ? "bg-[#FFB801] text-[#221E15]"
                                                : "bg-white text-[#221E15] hover:bg-[#F3EEE2]"
                                            }`}
                                    >
                                        <span
                                            className={`flex size-11 shrink-0 items-center justify-center rounded-sm border-2 border-[#221E15] text-sm font-bold ${isActive
                                                    ? "bg-white"
                                                    : "bg-[#FFB801]"
                                                }`}
                                        >
                                            {getInitials(workspace.name)}
                                        </span>

                                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                            <span className="truncate text-sm font-semibold">
                                                {workspace.name}
                                            </span>

                                            <span className="text-xs text-[#77736C]">
                                                {getRole(workspace)}
                                            </span>
                                        </span>

                                        {isActive && (
                                            <CheckIcon className="size-5 shrink-0" />
                                        )}
                                    </button>
                                );
                            })}

                            {!loading && workspaces.length === 0 && (
                                <p className="px-3 py-4 text-sm text-[#77736C]">
                                    {error ?? "No workspaces found."}
                                </p>
                            )}
                        </div>

                        <div className="my-2 border-t-2 border-[#E6E0D3]" />

                        <button
                            type="button"
                            onClick={() => {
                                setOpen(false);
                                router.push("/workspaces/new");
                            }}
                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[#221E15] transition-colors hover:bg-[#F3EEE2]"
                        >
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#221E15] text-[#FFB801]">
                                <PlusIcon className="size-5" />
                            </span>

                            <span className="text-sm font-medium">
                                Create workspace
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setOpen(false);
                                router.push("/workspaces");
                            }}
                            className="mt-0.5 flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm text-[#221E15] transition-colors hover:bg-[#F3EEE2]"
                        >
                            <span>View all workspaces</span>
                            <ChevronRightIcon className="size-4" />
                        </button>
                    </Popover.Popup>
                </Popover.Positioner>
            </Popover.Portal>
        </Popover.Root>
    );
}
