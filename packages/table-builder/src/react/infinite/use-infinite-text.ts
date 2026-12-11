import * as React from "react";
import type { MessageParams } from "../../core/message.ts";
import type { INFINITE_MESSAGES } from "../../core/messages/infinite.ts";
import { useMessages } from "../provider.tsx";
import { useFormatNumber } from "../use-format-number.ts";

type InfiniteMessageKey = keyof typeof INFINITE_MESSAGES;

export interface InfiniteText {
  (key: InfiniteMessageKey, params?: MessageParams): string;
  /** A count in the provider's locale. */
  number(value: number): string;
}

/** Infinite scroll's kit text, by its `table-builder.infinite.*` key. */
export function useInfiniteText(): InfiniteText {
  const { text } = useMessages();
  const formatNumber = useFormatNumber();
  return React.useMemo(
    () =>
      Object.assign((key: InfiniteMessageKey, params?: MessageParams) => text(key, params), {
        number: formatNumber,
      }),
    [text, formatNumber],
  );
}
