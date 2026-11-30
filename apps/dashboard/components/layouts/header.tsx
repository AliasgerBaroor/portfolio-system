
"use client";

import { Typography } from "@workspace/ui/components/typography/typography";
import { Frame } from "@workspace/ui/components/frame";

import { WorkspaceSelect } from "../workspace/workspace-select";
import { ProfileSelect } from "../ui/profile-select";
import { Bell } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Input } from "../ui/Input";
import Link from "next/link";
import { useWorkspace } from "@/contexts/workspace-context";

export default function Header() {
  const { activeWorkspaceId  } = useWorkspace()
  return (
    <header>
      <Frame
        radius="none"
        className="flex items-center justify-between px-6 py-4"
      >
        <div className="flex items-center gap-4">
          <Link href={`/workspaces/${activeWorkspaceId}`}>
          <Typography variant="heading-md">
            Logifex
          </Typography>
          </Link>

          <WorkspaceSelect />

          <Input placeholder="Search anything..." />
        </div>

        <div className="flex items-center gap-4">
          <Button size="icon-sm" className={"bg-white"}><Bell /></Button>
          <ProfileSelect />
        </div>

      </Frame>
    </header>
  );
}
