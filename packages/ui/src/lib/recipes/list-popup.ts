// React list popups (DropdownMenu, Select, Combobox) open on the fast motion tier and close one
// tier faster, keeping the recipes' fade and zoom-95. Effect UI shares those recipes and keeps
// their `duration-100`. The `duration-(--…)` form is one `cn` recognises, so it replaces that
// `duration-100`, and a consumer's own `duration-*` still replaces it in turn.
export const listPopupMotionClasses =
  "duration-(--transition-duration-fast) data-closed:duration-(--transition-duration-fast-exit)";
