// React list popups (DropdownMenu, Select, Combobox) and the command palette open on the fast
// motion tier, keeping the recipes' fade and zoom-95, and close on its exit time, as anything on
// a tier does (see globals.css). Effect UI shares those recipes and keeps their `duration-100`.
// The `duration-(--…)` form is one `cn` recognises, so it replaces that `duration-100`, and a
// consumer's own `duration-*` still replaces it in turn.
export const listPopupMotionClasses = "duration-(--transition-duration-fast)";
