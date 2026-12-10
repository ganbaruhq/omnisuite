import * as React from "react";
import type {
  FilterOption,
  LookupLabel,
  LookupSearch,
  OptionsSource,
} from "@omnisuite/table-builder/core";

/** A fake people directory the lookup stories search, as a page would its API. */
export interface Person {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

const NAMES = [
  "Ada Lovelace",
  "Grace Hopper",
  "Alan Turing",
  "Katherine Johnson",
  "Edsger Dijkstra",
  "Barbara Liskov",
  "Donald Knuth",
  "Margaret Hamilton",
  "Dennis Ritchie",
  "Frances Allen",
  "Ken Thompson",
  "Radia Perlman",
  "Tim Berners-Lee",
  "Hedy Lamarr",
  "John Backus",
  "Adele Goldberg",
  "Leslie Lamport",
  "Shafi Goldwasser",
  "Niklaus Wirth",
  "Annie Easley",
];

export const PEOPLE: readonly Person[] = NAMES.map((name, index) => ({
  id: `u-${1001 + index}`,
  name,
  email: `${name.split(" ")[0]?.toLowerCase()}@example.com`,
}));

/** A user id as people paste it. */
export const isUserId = (text: string): boolean => /^u-\d{4}$/.test(text);

const PAGE = 5;
const IDLE: LookupSearch = { items: [], hasMore: false, status: "ok" };

/**
 * The directory search as a page's hook: loading for `delayMs`, then at most five people whose
 * name or email contains the text. "fail" fails. Each search it starts is passed to `onSearch`.
 */
export function useDirectorySearch(
  typed: string,
  delayMs: number,
  onSearch: (query: string) => void,
): LookupSearch {
  const [result, setResult] = React.useState<LookupSearch>(IDLE);
  const report = React.useRef(onSearch);
  React.useEffect(() => {
    report.current = onSearch;
  });
  React.useEffect(() => {
    if (typed === "") {
      setResult(IDLE);
      return;
    }
    report.current(typed);
    setResult({ items: [], hasMore: false, status: "loading" });
    const timer = setTimeout(() => {
      if (typed === "fail") {
        setResult({ items: [], hasMore: false, status: "failed" });
        return;
      }
      const needle = typed.toLowerCase();
      const found = PEOPLE.filter(
        (person) => person.name.toLowerCase().includes(needle) || person.email.includes(needle),
      );
      setResult({
        items: found
          .slice(0, PAGE)
          .map((person) => ({ value: person.id, label: person.name, detail: person.email })),
        hasMore: found.length > PAGE,
        status: "ok",
      });
    }, delayMs);
    return () => clearTimeout(timer);
  }, [typed, delayMs]);
  return result;
}

/**
 * The page's own labels for set ids, as from a profile endpoint: loading for `delayMs`, then the
 * name, or failed for an id the directory doesn't know.
 */
export function useProfileLabels(
  id: string | undefined,
  delayMs: number,
): (value: string) => LookupLabel {
  const [labels, setLabels] = React.useState<Readonly<Record<string, LookupLabel>>>({});
  React.useEffect(() => {
    if (id === undefined) return;
    const timer = setTimeout(() => {
      const person = PEOPLE.find((candidate) => candidate.id === id);
      setLabels((current) => ({
        ...current,
        [id]: person === undefined ? { status: "failed" } : { status: "ok", label: person.name },
      }));
    }, delayMs);
    return () => clearTimeout(timer);
  }, [id, delayMs]);
  return (value) => labels[value] ?? { status: "loading" };
}

export const WORKFLOWS: readonly FilterOption[] = [
  "Welcome email",
  "Password reset",
  "Invoice issued",
  "Invoice overdue",
  "Seat added",
  "Seat removed",
  "Trial ending",
  "Plan changed",
  "Weekly digest",
  "Security alert",
].map((label, index) => ({ value: `wf-${index + 1}`, label }));

/** The workflow list as a page loads it: loading for `delayMs`, then loaded or failed. */
export function useWorkflows(outcome: "ok" | "failed", delayMs: number): OptionsSource {
  const [status, setStatus] = React.useState<OptionsSource["status"]>("loading");
  React.useEffect(() => {
    const timer = setTimeout(() => setStatus(outcome), delayMs);
    return () => clearTimeout(timer);
  }, [outcome, delayMs]);
  return { status, options: status === "ok" ? WORKFLOWS : [] };
}
