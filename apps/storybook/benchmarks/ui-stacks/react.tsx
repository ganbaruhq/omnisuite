import { createRoot } from "react-dom/client";
import { useState } from "react";
import { Button } from "@omnisuite/ui/components/button";
import { Checkbox } from "@omnisuite/ui/components/checkbox";
import { Input } from "@omnisuite/ui/components/input";

export function mount(container: HTMLElement, count: number) {
  function Form() {
    const [revision, setRevision] = useState(0);
    const [rows, setRows] = useState(() =>
      Array.from({ length: count }, (_, id) => ({
        id,
        name: `Collection ${id} / 0`,
        checked: false,
      })),
    );
    return (
      <main className="mx-auto flex max-w-2xl flex-col gap-3 p-6">
        <h1 className="text-xl font-semibold">Collections</h1>
        <Button
          id="update-all"
          onClick={() => {
            const next = revision + 1;
            setRows(
              rows.map((row) => ({
                ...row,
                name: `Collection ${row.id} / ${next}`,
                checked: next % 2 === 1,
              })),
            );
            setRevision(next);
          }}
        >
          Update all
        </Button>
        <output id="revision">{revision}</output>
        <div className="flex flex-col gap-2">
          {rows.map((row) => (
            <div key={row.id} data-row={row.id} className="flex items-center gap-3">
              <Checkbox
                aria-label={`Select ${row.id}`}
                checked={row.checked}
                onCheckedChange={(checked) => {
                  setRows(
                    rows.map((item) =>
                      item.id === row.id ? { ...item, checked: checked === true } : item,
                    ),
                  );
                }}
              />
              <Input
                aria-label={`Name ${row.id}`}
                value={row.name}
                onChange={(event) => {
                  const name = event.target.value;
                  setRows(rows.map((item) => (item.id === row.id ? { ...item, name } : item)));
                }}
              />
            </div>
          ))}
        </div>
      </main>
    );
  }
  const root = createRoot(container);
  root.render(<Form />);
  return () => root.unmount();
}
