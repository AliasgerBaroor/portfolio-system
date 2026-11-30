
"use client";

import type { ComponentProps } from "react";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { ChevronDownIcon, CheckIcon } from "lucide-react";

import { cn } from "@workspace/ui/lib/utils";
import { Button } from "./button";
import { Frame } from "./frame";

type SelectProps = ComponentProps<typeof SelectPrimitive.Root>;
type SelectTriggerProps = ComponentProps<typeof SelectPrimitive.Trigger>;
type SelectValueProps = ComponentProps<typeof SelectPrimitive.Value>;
type SelectContentProps = ComponentProps<typeof SelectPrimitive.Popup>;
type SelectItemProps = ComponentProps<typeof SelectPrimitive.Item>;

function Select(props: SelectProps) {
    return <SelectPrimitive.Root {...props} />;
}

function SelectTrigger({
    className,
    children,
    ...props
}: SelectTriggerProps) {
    return (
        <SelectPrimitive.Trigger
            {...props}
            className={cn("outline-none", className)}
            render={
                <Button
                    frameStrength="low"
                    size="sm"
                    className="flex gap-2"
                >
                    {children}
                    <ChevronDownIcon className="size-5" />
                </Button>
            }
        />
    );
}

function SelectValue(props: SelectValueProps) {
    return <SelectPrimitive.Value {...props} />;
}

function SelectContent({
    children,
    className,
    ...props
}: SelectContentProps) {
    return (
        <SelectPrimitive.Portal>
            <SelectPrimitive.Positioner
                sideOffset={8}
                align="start"
                className="z-50 outline-none"
            >
                <Frame
                    strength="low"
                    radius="md"
                    className="min-w-[190px] overflow-hidden bg-white p-1"
                >
                    <SelectPrimitive.Popup
                        {...props}
                        className={cn("outline-none", className)}
                    >
                        {children}
                    </SelectPrimitive.Popup>
                </Frame>
            </SelectPrimitive.Positioner>
        </SelectPrimitive.Portal>
    );
}

function SelectItem({
    children,
    className,
    ...props
}: SelectItemProps) {
    return (
        <SelectPrimitive.Item
            {...props}
            className={cn(
                "flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm outline-none",
                "data-[highlighted]:bg-[#fff1c9]",
                "data-[selected]:bg-[#fff1c9]",
                "data-[selected]:font-medium",
                className
            )}
        >
            <SelectPrimitive.ItemText>
                {children}
            </SelectPrimitive.ItemText>

            <SelectPrimitive.ItemIndicator>
                <CheckIcon className="size-4" />
            </SelectPrimitive.ItemIndicator>
        </SelectPrimitive.Item>
    );
}

export {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
};
