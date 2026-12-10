
"use client";

import { useRouter } from "next/navigation";

import {
    Select,
    SelectTrigger,
    SelectContent,
} from "@workspace/ui/components/select";

import { SettingsIcon, LogOutIcon } from "lucide-react";

import { useAuth } from "../../contexts/auth-context";
import { getUserInitials } from "@/lib/get-user-intials";

export function ProfileSelect() {
    const router = useRouter();
    const { logout, user } = useAuth();

    const displayUser = {
        name: user?.fullName,
        email: user?.email,
        initials: getUserInitials(user?.fullName ?? ""),
    };

    async function handleLogout() {
        try {
            await logout();
            router.replace("/login");
        } catch (error) {
            console.error(error);
        }
    }

    return (
        <Select>
            <SelectTrigger>
                <span className="flex items-center gap-2">
                    <span className="rounded-[6px] py-[1px] px-1">
                        {displayUser.initials} 
                    </span>

                </span>
            </SelectTrigger>

            <SelectContent className="min-w-[240px]">
                {/* Profile information */}
                <div className="px-3 py-3">
                    <p className="text-sm font-semibold">
                        {displayUser.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {displayUser.email}
                    </p>
                </div>

                <div className="my-1 border-t border-border" />

                {/* Settings */}
                <div >
                    {/* Settings */}
                    <button
                        type="button"
                        onClick={() => router.push("/settings")}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-[#FFF3D0] active:bg-[#FFB801]"
                    >
                        <SettingsIcon className="size-4" />
                        Settings
                    </button>

                    <div className="my-1 border-t border-border" />

                    {/* Logout */}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive hover:bg-[#FFF3D0] active:bg-[#FFB801]"
                    >
                        <LogOutIcon className="size-4" />
                        Log out
                    </button>
                </div>
            </SelectContent>
        </Select>
    );
}
