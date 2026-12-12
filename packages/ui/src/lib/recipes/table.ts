export const tableContainerClasses = ["relative w-full overflow-x-auto"];

export const tableClasses = ["w-full caption-bottom text-sm"];

export const tableHeaderClasses = ["bg-muted/50 [&_tr]:border-b [&_tr]:hover:bg-transparent"];

export const tableBodyClasses = ["[&_tr:last-child]:border-0"];

export const tableFooterClasses = ["border-t bg-muted/50 font-medium [&>tr]:last:border-b-0"];

export const tableRowClasses = [
  "border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
  "focus-visible:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-clickable:cursor-pointer",
];

export const tableHeadClasses = [
  "h-10 px-2 text-left align-middle text-xs font-medium whitespace-nowrap text-muted-foreground",
];

export const tableCellClasses = ["p-2 align-middle whitespace-nowrap"];

export const tableCaptionClasses = ["mt-4 text-sm text-muted-foreground"];
