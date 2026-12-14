"use client";

import * as React from "react";
import { IconSelector } from "@tabler/icons-react";
import { cn } from "cn";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@omnisuite/ui/components/dropdown-menu";
import { SidebarMenuButton } from "@omnisuite/ui/components/sidebar";

export interface WorkspaceOption {
  readonly id?: string;
  readonly name: string;
  readonly plan?: string;
}

export interface WorkspaceSwitcherProps<T extends WorkspaceOption = WorkspaceOption> {
  readonly workspaces: ReadonlyArray<T>;
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onValueChange?: (workspace: T) => void;
  readonly label?: string;
  readonly className?: string;
}

function workspaceKey(workspace: WorkspaceOption): string {
  return workspace.id ?? workspace.name;
}

function WorkspaceSwitcher<T extends WorkspaceOption = WorkspaceOption>({
  workspaces,
  value,
  defaultValue,
  onValueChange,
  label = "Workspaces",
  className,
}: WorkspaceSwitcherProps<T>) {
  const [internalKey, setInternalKey] = React.useState<string | undefined>(
    () => defaultValue ?? (workspaces[0] ? workspaceKey(workspaces[0]) : undefined),
  );
  const selectedKey = value ?? internalKey;
  const active =
    workspaces.find((workspace) => workspaceKey(workspace) === selectedKey) ?? workspaces[0];

  if (!active) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton
            data-omnisuite-slot="workspace-switcher"
            aria-label={`${label}: ${active.name}`}
            className={cn(
              "px-2 font-medium data-open:bg-sidebar-accent group-data-[collapsible=icon]:gap-0",
              className,
            )}
          />
        }
      >
        <span className="min-w-0 flex-1 truncate transition-[opacity,width] duration-(--sidebar-animation-duration) ease-(--sidebar-easing) motion-reduce:transition-none group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:opacity-0">
          {active.name}
        </span>
        <IconSelector className="text-muted-foreground" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-56" align="start" side="bottom" sideOffset={4}>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          {workspaces.map((workspace, index) => {
            const key = workspaceKey(workspace);
            return (
              <DropdownMenuItem
                key={key}
                onSelect={() => {
                  if (value === undefined) {
                    setInternalKey(key);
                  }
                  onValueChange?.(workspace);
                }}
              >
                {workspace.name}
                <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { WorkspaceSwitcher };
