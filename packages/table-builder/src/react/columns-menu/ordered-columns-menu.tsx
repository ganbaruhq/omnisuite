import { closestCenter, DndContext, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMessages } from "../provider.tsx";
import type { ColumnsMenuProps } from "./columns-menu.tsx";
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
  IconGripVertical,
  IconLayoutColumns,
  IconPin,
  IconPinnedFilled,
} from "@tabler/icons-react";

export function OrderedColumnsMenu({
  columns,
  ordering: { columnBorders, onColumnBordersChange, pins, onChange, onPin, onReset },
  columnVisibility,
  onColumnVisibilityChange,
}: ColumnsMenuProps & { ordering: ColumnOrdering }) {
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
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        <IconLayoutColumns data-icon="inline-start" aria-hidden="true" />
        {text("table-builder.columns.menu")}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 gap-2">
        <PopoverTitle className="text-xs">{text("table-builder.columns.manage")}</PopoverTitle>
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
            <div
              data-column-list=""
              className="max-h-[50vh] overflow-x-hidden overflow-y-auto overscroll-contain"
            >
              {columns.map((column, index) => (
                <SortableColumn
                  key={column.id}
                  column={column}
                  pinned={pins.includes(column.id)}
                  onPin={() => onPin(column.id)}
                  visible={column.hideable === false || columnVisibility[column.id] !== false}
                  onToggle={(checked) => onColumnVisibilityChange(column.id, checked)}
                  onMove={(delta) => move(index, index + delta)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
        <label className="-mx-2.5 flex items-center justify-between gap-2 border-t px-4.5 pt-2">
          <Text as="span" size="xs">
            {text("table-builder.columns.borders")}
          </Text>
          <Switch
            aria-label={text("table-builder.columns.borders")}
            checked={columnBorders}
            onCheckedChange={onColumnBordersChange}
          />
        </label>
        <Button variant="outline" size="sm" onClick={onReset}>
          {text("table-builder.columns.reset")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}

function SortableColumn({
  column: { id, label, hideable },
  visible,
  pinned,
  onPin,
  onToggle,
  onMove,
}: {
  column: ColumnsMenuProps["columns"][number];
  visible: boolean;
  pinned: boolean;
  onPin: () => void;
  onToggle: (checked: boolean) => void;
  onMove: (delta: number) => void;
}) {
  const { text } = useMessages();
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
      className={`flex items-center rounded-md hover:bg-muted ${isDragging ? "relative z-10 bg-popover shadow-sm" : ""}`}
    >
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
