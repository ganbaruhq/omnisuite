import * as React from "react";
import type { MessageParams } from "../../core/message.ts";
import type { INFINITE_MESSAGES } from "../../core/messages/infinite.ts";
import { useMessages } from "../provider.tsx";

type InfiniteMessageKey = keyof typeof INFINITE_MESSAGES;

export interface InfiniteText {
  (key: InfiniteMessageKey, params?: MessageParams): string;
  /** A count in the provider's locale. */
  number(value: number): string;
}

/** Infinite scroll's kit text, by its `table-builder.infinite.*` key. */
export function useInfiniteText(): InfiniteText {
  const { text, locale } = useMessages();
  return React.useMemo(() => {
    const format = new Intl.NumberFormat(locale);
    return Object.assign((key: InfiniteMessageKey, params?: MessageParams) => text(key, params), {
      number: (value: number) => format.format(value),
    });
  }, [text, locale]);
}
