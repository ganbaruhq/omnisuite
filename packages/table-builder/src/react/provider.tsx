import * as React from "react";
import {
  createMessageResolver,
  type MessageResolver,
  type Messages,
  type Translator,
} from "../core/message.ts";
import { devWarn } from "./dev.ts";

const warnMissing = (key: string) =>
  devWarn(`message:${key}`, `No text for "${key}"; showing its fallback.`);

const MessagesContext = React.createContext<MessageResolver>(
  createMessageResolver({ onMissing: warnMissing }),
);

export interface TableBuilderProviderProps {
  /** The page's i18n library. Its `locale` drives every `Intl` call. */
  readonly translator?: Translator | undefined;
  /** Text by key, looked up after the translator and before the kit's English defaults. */
  readonly messages?: Messages | undefined;
  readonly children?: React.ReactNode;
}

/** Gives every table below it the page's text. Without one, the kit shows English. */
export function TableBuilderProvider({
  translator,
  messages,
  children,
}: TableBuilderProviderProps) {
  const resolver = React.useMemo(
    () => createMessageResolver({ translator, messages, onMissing: warnMissing }),
    [translator, messages],
  );
  return <MessagesContext.Provider value={resolver}>{children}</MessagesContext.Provider>;
}

/** The kit's text (`text`) and a declaration's (`message`), in the provider's language. */
export const useMessages = (): MessageResolver => React.useContext(MessagesContext);
