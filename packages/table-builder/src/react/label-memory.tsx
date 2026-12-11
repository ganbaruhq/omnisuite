import * as React from "react";

/**
 * The labels of lookup results picked in one mounted table, by field and value. It lives in
 * memory only: never in storage or the URL, and gone when the table unmounts.
 */
export interface LabelMemory {
  recall(field: string, value: string): string | undefined;
  remember(field: string, value: string, label: string): void;
}

const FORGETFUL: LabelMemory = { recall: () => undefined, remember: () => {} };

const LabelMemoryContext = React.createContext<LabelMemory>(FORGETFUL);

const keyOf = (field: string, value: string) => JSON.stringify([field, value]);

/** Gives the table below it its own label memory. */
export function LabelMemoryProvider({ children }: { readonly children?: React.ReactNode }) {
  const [labels, setLabels] = React.useState<ReadonlyMap<string, string>>(() => new Map());
  const memory = React.useMemo<LabelMemory>(
    () => ({
      recall: (field, value) => labels.get(keyOf(field, value)),
      remember: (field, value, label) =>
        setLabels((current) => {
          const key = keyOf(field, value);
          return current.get(key) === label ? current : new Map(current).set(key, label);
        }),
    }),
    [labels],
  );
  return <LabelMemoryContext.Provider value={memory}>{children}</LabelMemoryContext.Provider>;
}

export const useLabelMemory = (): LabelMemory => React.useContext(LabelMemoryContext);
