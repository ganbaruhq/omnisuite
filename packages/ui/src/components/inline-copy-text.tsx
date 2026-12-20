"use client";

import type { ReactNode } from "react";
import { IconCopy } from "@tabler/icons-react";
import { cn } from "cn";
import { Button } from "@omnisuite/ui/components/button";
import { toast } from "@omnisuite/ui/components/toast";

export type InlineCopyTextProps = (
  | { children: string; value?: never }
  | { children: ReactNode; value: string }
) & {
  className?: string;
  labels?: { copyAction?: string; copied?: string; failed?: string };
};

/** Copy plain text directly, or supply the full value for formatted or abbreviated content. */
export function InlineCopyText(props: InlineCopyTextProps) {
  const { children, className, labels } = props;
  const label = labels?.copyAction ?? "Copy";
  const copy = async () => {
    const value = props.value === undefined ? props.children : props.value;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      toast({ type: "error", title: labels?.failed ?? "Could not copy" });
      return;
    }
    toast({ type: "success", title: labels?.copied ?? "Copied" });
  };

  return (
    <span
      data-slot="inline-copy-text"
      className={cn(
        "group/copy inline-flex max-w-full min-w-0 items-center gap-1 align-middle",
        className,
      )}
    >
      {children}
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={label}
        title={label}
        className="-my-1 shrink-0 text-muted-foreground [@media(hover:hover)]:opacity-0 group-hover/copy:opacity-100 group-focus-within/copy:opacity-100"
        onClick={(event) => {
          event.stopPropagation();
          void copy();
        }}
      >
        <IconCopy aria-hidden="true" />
      </Button>
    </span>
  );
}
