
"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { CheckIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@workspace/ui/components/button";

import type {
    ResourceSelectorProps,
} from "./resource-selector.types";

export function ResourceSelector({
    label,
    heading,
    options,
    value,
    onValueChange,
    loading = false,
    error = null,
    onRetry,
    emptyMessage = "No resources found.",
    action,
}: ResourceSelectorProps) {
    const [open, setOpen] = useState(false);

    const selectedOption = options.find(
        (option) => option.id === value
    );

    const triggerLabel = loading
        ? `Loading ${label.toLowerCase()}s...`
        : `${label}: ${selectedOption?.label ?? `No ${label.toLowerCase()}`}`;

    return (
        <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger
                disabled={loading || options.length === 0}
                className="outline-none cursor-pointer"
                render={
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-auto gap-2 py-2.5"
                    >
                        <span className="whitespace-nowrap">
                            {triggerLabel}
                        </span>

                        <ChevronRightIcon className="size-4 rotate-90" />
                    </Button>
                }
            />

            <Popover.Portal>
                <Popover.Positioner
                    side="bottom"
                    align="start"
                    sideOffset={14}
                    className="z-50 outline-none"
                >
                    <Popover.Popup className="w-[360px] max-w-[calc(100vw-24px)] rounded-[18px] border-2 border-[#221E15] bg-white p-2.5 shadow-[0_5px_0_#221E15] outline-none">
                        <h6 className="px-2 pb-2 pt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#77736C]">
                            {heading}
                        </h6>

                        <div className="flex flex-col gap-0.5">
                            {loading && (
                                <p className="px-3 py-4 text-sm text-[#77736C]">
                                    Loading {label.toLowerCase()}s...
                                </p>
                            )}

                            {!loading && error && (
                                <div className="px-3 py-4 text-sm text-[#77736C]">
                                    <p>{error}</p>

                                    {onRetry && (
                                        <button
                                            type="button"
                                            onClick={() => onRetry()}
                                            className="mt-2 font-semibold text-[#221E15] underline"
                                        >
                                            Try again
                                        </button>
                                    )}
                                </div>
                            )}

                            {!loading && !error && options.length === 0 && (
                                <p className="px-3 py-4 text-sm text-[#77736C]">
                                    {emptyMessage}
                                </p>
                            )}

                            {!loading && !error && options.map((option) => {
                                const isSelected = option.id === value;

                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        disabled={option.disabled}
                                        onClick={() => {
                                            onValueChange(option.id);
                                            setOpen(false);
                                        }}
                                        className={`flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left transition-colors ${isSelected
                                                ? "bg-[#FFB801] text-[#221E15]"
                                                : "bg-white text-[#221E15] hover:bg-[#F3EEE2]"
                                            }`}
                                    >
                                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                            <span className="truncate text-sm font-semibold">
                                                {option.label}
                                            </span>

                                            {option.description && (
                                                <span className="text-xs text-[#77736C]">
                                                    {option.description}
                                                </span>
                                            )}
                                        </span>

                                        {isSelected && (
                                            <CheckIcon className="size-5 shrink-0" />
                                        )}
                                    </button>
                                );
                            })}

                        </div>

                        {action && (
                            <>
                                <div className="my-2 border-t-2 border-[#E6E0D3]" />

                                <button
                                    type="button"
                                    onClick={() => {
                                        setOpen(false);
                                        action.onSelect();
                                    }}
                                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#221E15] transition-colors hover:bg-[#F3EEE2]"
                                >
                                    {action.label}
                                </button>
                            </>
                        )}
                    </Popover.Popup>
                </Popover.Positioner>
            </Popover.Portal>
        </Popover.Root>
    );
}
