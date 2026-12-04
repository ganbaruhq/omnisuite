export type Surface = "form" | "overlays";
export type Stack = "react" | "effect";
export type MountOptions = { count: number; surface: Surface };
export type Row = { id: number; name: string; checked: boolean };
export const seedRows = (count: number): Row[] =>
  Array.from({ length: count }, (_, id) => ({ id, name: `Collection ${id} / 0`, checked: false }));
export const choices = [
  { value: "owner", label: "Owner" },
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
];
export type Mount = (container: HTMLElement, options: MountOptions) => () => Promise<void>;
