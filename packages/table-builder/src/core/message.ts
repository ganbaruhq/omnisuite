import { DEFAULT_MESSAGES } from "./messages/index.ts";

export type MessageParams = Readonly<Record<string, string | number>>;

/**
 * Text a table declares: a plain string, or a key the page's translator resolves, with the
 * text to show when it can't.
 */
export type Message =
  | string
  | { readonly key: string; readonly params?: MessageParams; readonly fallback: string };

/** The page's i18n library, behind one function. `locale` drives every `Intl` call. */
export interface Translator {
  readonly locale: string;
  /** The text for `key`, or `undefined` (or the key itself) when it has none. */
  t(key: string, params?: MessageParams): string | undefined;
}

/** Text by key, which a page passes instead of (or under) a translator. `{name}` marks a param. */
export type Messages = Readonly<Record<string, string>>;

export interface MessageResolverOptions {
  readonly translator?: Translator | undefined;
  readonly messages?: Messages | undefined;
  /**
   * Called for a key that neither the translator nor the messages object has, when the page
   * supplied either, and for a kit key with no English default.
   */
  readonly onMissing?: ((key: string) => void) | undefined;
}

export interface MessageResolver {
  readonly locale: string;
  /** The kit's own text, by its `table-builder.*` key. */
  text(key: string, params?: MessageParams): string;
  /** A declaration's text. */
  message(message: Message): string;
}

export function formatMessage(template: string, params?: MessageParams): string {
  if (params === undefined) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : match,
  );
}

/** Lookup order: the translator, then the messages object, then the kit's English defaults. */
export function createMessageResolver(options: MessageResolverOptions = {}): MessageResolver {
  const { translator, messages, onMissing } = options;
  const localized = translator !== undefined || messages !== undefined;

  const lookup = (key: string, params: MessageParams | undefined): string | undefined => {
    const translated = translator?.t(key, params);
    if (translated !== undefined && translated !== key) return translated;
    const template = messages?.[key];
    return template === undefined ? undefined : formatMessage(template, params);
  };

  const resolve = (key: string, params: MessageParams | undefined, fallback?: string) => {
    const found = lookup(key, params);
    if (found !== undefined) return found;
    const template = fallback ?? DEFAULT_MESSAGES[key];
    if (localized || template === undefined) onMissing?.(key);
    return formatMessage(template ?? key, params);
  };

  return {
    locale: translator?.locale ?? "en",
    text: (key, params) => resolve(key, params),
    message: (message) =>
      typeof message === "string"
        ? message
        : resolve(message.key, message.params, message.fallback),
  };
}
