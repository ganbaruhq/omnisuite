import {
  tableBodyClasses,
  tableCaptionClasses,
  tableCellClasses,
  tableClasses,
  tableContainerClasses,
  tableFooterClasses,
  tableHeadClasses,
  tableHeaderClasses,
  tableRowClasses,
} from "@omnisuite/ui/lib/recipes/table";
import * as React from "react";
import { cn } from "cn";

/**
 * A data table: a native `<table>` in a container that scrolls sideways when the columns
 * outgrow it.
 *
 *   <Table>
 *     <TableHeader><TableRow><TableHead>Name</TableHead></TableRow></TableHeader>
 *     <TableBody><TableRow><TableCell>Ada</TableCell></TableRow></TableBody>
 *   </Table>
 */
function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div data-slot="table-container" className={cn(...tableContainerClasses)}>
      <table data-slot="table" className={cn(...tableClasses, className)} {...props} />
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead data-slot="table-header" className={cn(...tableHeaderClasses, className)} {...props} />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn(...tableBodyClasses, className)} {...props} />;
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot data-slot="table-footer" className={cn(...tableFooterClasses, className)} {...props} />
  );
}

/**
 * A row. `data-state="selected"` fills it. A row that opens something on click is focusable
 * (`tabIndex={0}`) and marked `data-clickable`, which gives it a pointer and a focus outline.
 */
function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return <tr data-slot="table-row" className={cn(...tableRowClasses, className)} {...props} />;
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return <th data-slot="table-head" className={cn(...tableHeadClasses, className)} {...props} />;
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return <td data-slot="table-cell" className={cn(...tableCellClasses, className)} {...props} />;
}

function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn(...tableCaptionClasses, className)}
      {...props}
    />
  );
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
