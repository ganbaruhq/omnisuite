import * as React from "react";
import { useMessages } from "./provider.tsx";

/** Formats a count in the provider's locale: `1,234`, or `1.234` in Vietnamese. */
export function useFormatNumber(): (value: number) => string {
  const { locale } = useMessages();
  return React.useMemo(() => {
    const format = new Intl.NumberFormat(locale);
    return (value: number) => format.format(value);
  }, [locale]);
}
