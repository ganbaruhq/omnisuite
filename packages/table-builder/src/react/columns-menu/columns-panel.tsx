import { closestCenter, DndContext, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type * as React from "react";
import { useMessages } from "../provider.tsx";
import type { ColumnsMenuProps } from "./columns-menu.tsx";
import type { ColumnSizing } from "./use-column-sizing.ts";
import type { ColumnOrdering } from "./use-column-order.ts";
import { Button } from "@omnisuite/ui/components/button";
import { Checkbox } from "@omnisuite/ui/components/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@omnisuite/ui/components/popover";
import { Switch } from "@omnisuite/ui/components/switch";
import { Text } from "@omnisuite/ui/components/text";
import {
  IconArrowAutofitWidth,
  IconGripVertical,
  IconLayoutColumns,
  IconPin,
  IconPinnedFilled,
  IconTextWrap,
  IconTextWrapDisabled,
} from "@tabler/icons-react";

type Column = ColumnsMenuProps["columns"][number];

const ROW = "flex items-center rounded-md hover:bg-muted";

/** The "Columns" menu for tables where the viewer also orders, pins or wraps columns. */
export function ColumnsPanel({
  columns,
  ordering,
  columnSizing,
  columnVisibility,
  onColumnVisibilityChange,
}: ColumnsMenuProps) {
  const { text } = useMessages();
  const choices = (column: Column): ColumnChoicesProps => ({
    column,
    visible: column.hideable === false || columnVisibility[column.id] !== false,
    onToggle: (checked) => onColumnVisibilityChange(column.id, checked),
    sizing: columnSizing,
  });
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        <IconLayoutColumns data-icon="inline-start" aria-hidden="true" />
        {text("table-builder.columns.menu")}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 gap-2">
        <PopoverTitle className="text-xs">{text("table-builder.columns.manage")}</PopoverTitle>
        {ordering ? (
          <SortableColumns columns={columns} ordering={ordering} choices={choices} />
        ) : (
          <ColumnList>
            {columns.map((column) => (
              <div key={column.id} className={ROW}>
                <ColumnChoices {...choices(column)} />
              </div>
            ))}
          </ColumnList>
        )}
        <div className="-mx-2.5 flex flex-col gap-2 border-t px-4.5 pt-2">
          {ordering && (
            <Toggle
              label={text("table-builder.columns.borders")}
              checked={ordering.columnBorders}
              onChange={ordering.onColumnBordersChange}
            />
          )}
          {columnSizing && (
            <Toggle
              label={text("table-builder.columns.resizing")}
              checked={columnSizing.resizing}
              onChange={columnSizing.onResizingChange}
            />
          )}
          {columnSizing?.onFitChange && (
            <Toggle
              label={text("table-builder.columns.fit")}
              checked={columnSizing.fit === true}
              onChange={columnSizing.onFitChange}
            />
          )}
        </div>
        {ordering && (
          <Button variant="outline" size="sm" onClick={ordering.onReset}>
            {text("table-builder.columns.reset")}
          </Button>
        )}
        {columnSizing && (
          <Button variant="outline" size="sm" onClick={columnSizing.onReset}>
            {text("table-builder.columns.resetSizing")}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2">
      <Text as="span" size="xs">
        {label}
      </Text>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

function ColumnList({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-column-list=""
      className="max-h-[50vh] overflow-x-hidden overflow-y-auto overscroll-contain"
    >
      {children}
    </div>
  );
}

interface ColumnChoicesProps {
  readonly column: Column;
  readonly visible: boolean;
  readonly onToggle: (checked: boolean) => void;
  readonly sizing: ColumnSizing | undefined;
}

/** What every row offers: whether the column shows and, with column sizing, whether its text wraps and it fits. */
function ColumnChoices({
  column: { id, label, hideable },
  visible,
  onToggle,
  sizing,
}: ColumnChoicesProps) {
  const { text } = useMessages();
  const wrap = sizing?.wraps[id] === true;
  const fit = sizing?.fits?.[id] ?? sizing?.fit === true;
  return (
    <>
      <label className="flex min-w-0 flex-1 items-center gap-2.5 py-1.5 ps-2">
        <Checkbox
          aria-label={label}
          disabled={hideable === false}
          checked={visible}
          onCheckedChange={(checked) => onToggle(checked === true)}
        />
        <Text as="span" size="xs" truncate>
          {label}
        </Text>
      </label>
      {sizing && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="w-6"
          aria-label={text("table-builder.columns.wrapLabel", { label })}
          aria-pressed={wrap}
          title={text(wrap ? "table-builder.columns.noWrap" : "table-builder.columns.wrap")}
          onClick={() => sizing.onWrapChange(id, !wrap)}
        >
          {wrap ? (
            <IconTextWrap className="text-primary" aria-hidden="true" />
          ) : (
            <IconTextWrapDisabled aria-hidden="true" />
          )}
        </Button>
      )}
      {sizing?.onColumnFitChange && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="w-6"
          aria-label={text("table-builder.columns.fitLabel", { label })}
          aria-pressed={fit}
          title={text(fit ? "table-builder.columns.unfit" : "table-builder.columns.fit")}
          onClick={() => sizing.onColumnFitChange?.(id, !fit)}
        >
          <IconArrowAutofitWidth className={fit ? "text-primary" : undefined} aria-hidden="true" />
        </Button>
      )}
    </>
  );
}

function SortableColumns({
  columns,
  ordering: { pins, onChange, onPin },
  choices,
}: {
  columns: readonly Column[];
  ordering: ColumnOrdering;
  choices: (column: Column) => ColumnChoicesProps;
}) {
  const { text } = useMessages();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const ids = columns.map(({ id }) => id);
  function move(from: number, to: number) {
    if (from >= 0 && to >= 0 && to < ids.length && from !== to) {
      const boundary = ids.filter((id) => pins.includes(id)).length;
      const target = from < boundary ? Math.min(to, boundary - 1) : Math.max(to, boundary);
      if (target !== from) {
        onChange(arrayMove(ids, from, target));
      }
    }
  }
  return (
    <DndContext
      sensors={sensors}
      modifiers={[restrictToParentElement, restrictToVerticalAxis]}
      autoScroll={{ canScroll: (element) => element.hasAttribute("data-column-list") }}
      collisionDetection={closestCenter}
      accessibility={{
        screenReaderInstructions: {
          draggable: text("table-builder.columns.instructions"),
        },
      }}
      onDragEnd={({ active, over }) => {
        if (over) {
          move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
        }
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ColumnList>
          {columns.map((column, index) => (
            <SortableColumn
              key={column.id}
              {...choices(column)}
              pinned={pins.includes(column.id)}
              onPin={() => onPin(column.id)}
              onMove={(delta) => move(index, index + delta)}
            />
          ))}
        </ColumnList>
      </SortableContext>
    </DndContext>
  );
}

function SortableColumn({
  pinned,
  onPin,
  onMove,
  ...choices
}: ColumnChoicesProps & {
  pinned: boolean;
  onPin: () => void;
  onMove: (delta: number) => void;
}) {
  const { text } = useMessages();
  const { id, label } = choices.column;
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${ROW} ${isDragging ? "relative z-10 bg-popover shadow-sm" : ""}`}
    >
      <ColumnChoices {...choices} />
      <Button
        variant="ghost"
        size="icon-sm"
        className="w-6"
        aria-label={text("table-builder.columns.pinLabel", { label })}
        aria-pressed={pinned}
        title={text(pinned ? "table-builder.columns.unpin" : "table-builder.columns.pin")}
        onClick={onPin}
      >
        {pinned ? (
          <IconPinnedFilled className="text-primary" aria-hidden="true" />
        ) : (
          <IconPin aria-hidden="true" />
        )}
      </Button>
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={text("table-builder.columns.move", { label })}
        aria-keyshortcuts="ArrowUp ArrowDown"
        className="grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-ring active:cursor-grabbing"
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            onMove(event.key === "ArrowUp" ? -1 : 1);
          }
        }}
      >
        <IconGripVertical className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
