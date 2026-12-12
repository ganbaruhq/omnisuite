import {
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
} from "@tabler/icons-react";
import * as React from "react";
import { Button } from "@omnisuite/ui/components/button";
import { NativeSelect, NativeSelectOption } from "@omnisuite/ui/components/native-select";
import { Spinner } from "@omnisuite/ui/components/spinner";
import { Text } from "@omnisuite/ui/components/text";
import { cn } from "cn";
import { useMessages } from "../provider.tsx";
import { useFormatNumber } from "../use-format-number.ts";
import { canMove, range, type PageDirection, type PagerModel } from "./pager-model.ts";

export interface PagerProps {
  readonly className?: string;
  /** The page shown, from the table's state and what the API returned. */
  readonly pager: PagerModel;
  /** The size picker's choices. */
  readonly sizes: readonly number[];
  /** A page is loading: the summary shows a spinner and every control is disabled. */
  readonly loading?: boolean;
  /** Moves to a page of a page/size table, counted from 1. */
  readonly onPage: (page: number) => void;
  /** Moves to a cursor table's previous or next page. */
  readonly onCursor: (direction: PageDirection) => void;
  readonly onSize: (size: number) => void;
}

/**
 * The footer pager for `paging: "pages"`: the rows shown on the left; the size picker, the page
 * number and first, previous, next and last on the right. A cursor table has no count, so it
 * shows its rows and moves only to the previous or next page.
 */
export function Pager({
  className,
  pager,
  sizes,
  loading = false,
  onPage,
  onCursor,
  onSize,
}: PagerProps) {
  const { text } = useMessages();
  const formatNumber = useFormatNumber();
  const movable = canMove(pager);
  const move = (direction: PageDirection) =>
    pager.kind === "page"
      ? onPage(pager.page + (direction === "next" ? 1 : -1))
      : onCursor(direction);

  let summary = text("table-builder.pager.rows", { count: formatNumber(pager.rows) });
  if (pager.kind === "page" && pager.rows > 0) {
    const { from, to } = range(pager);
    summary = text("table-builder.pager.range", {
      from: formatNumber(from),
      to: formatNumber(to),
      total: formatNumber(pager.total),
    });
  }

  const button = (label: string, enabled: boolean, onClick: () => void, icon: React.ReactNode) => (
    <Button
      variant="outline"
      size="icon-sm"
      aria-label={label}
      disabled={loading || !enabled}
      onClick={onClick}
    >
      {icon}
    </Button>
  );

  return (
    <nav
      aria-label={text("table-builder.pager.label")}
      aria-busy={loading || undefined}
      data-slot="pager"
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3", className)}
    >
      <Text as="span" variant="secondary" size="sm" className="flex items-center gap-1.5">
        {loading && <Spinner aria-label={text("table-builder.pager.loading")} />}
        <span aria-live="polite" className="tabular-nums">
          {summary}
        </span>
      </Text>
      <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2">
        <Text as="span" variant="secondary" size="sm" className="flex items-center gap-2">
          <span aria-hidden="true" className="hidden sm:inline">
            {text("table-builder.pager.size")}
          </span>
          <NativeSelect
            size="sm"
            aria-label={text("table-builder.pager.size")}
            value={pager.size}
            disabled={loading}
            onChange={(event) => onSize(Number(event.target.value))}
          >
            {sizes.map((size) => (
              <NativeSelectOption key={size} value={size}>
                {formatNumber(size)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Text>
        {pager.kind === "page" && (
          <Text as="span" variant="secondary" size="sm" className="tabular-nums">
            {text("table-builder.pager.page", {
              page: formatNumber(pager.page),
              pages: formatNumber(Math.max(1, pager.totalPages)),
            })}
          </Text>
        )}
        <div className="flex items-center gap-1">
          {pager.kind === "page" &&
            button(
              text("table-builder.pager.first"),
              movable.previous,
              () => onPage(1),
              <IconChevronsLeft aria-hidden="true" />,
            )}
          {button(
            text("table-builder.pager.previous"),
            movable.previous,
            () => move("previous"),
            <IconChevronLeft aria-hidden="true" />,
          )}
          {button(
            text("table-builder.pager.next"),
            movable.next,
            () => move("next"),
            <IconChevronRight aria-hidden="true" />,
          )}
          {pager.kind === "page" &&
            button(
              text("table-builder.pager.last"),
              movable.next,
              () => onPage(pager.totalPages),
              <IconChevronsRight aria-hidden="true" />,
            )}
        </div>
      </div>
    </nav>
  );
}
