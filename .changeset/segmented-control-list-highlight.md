---
"@omnisuite/ui": minor
---

The React `SegmentedControl` draws its sliding indicator with the shared `ListHighlight`, with no visible change: same size, alignment, 200ms ease-in-out slide and `ControlSize` scale, for checked radios, `aria-current="page"` links and pressed toggles. The indicator keeps `data-slot="segmented-control-indicator"`. `ListHighlight` gains three optional settings: a `data-slot` of its own (default `list-highlight`) and other attributes, which pass through to the element, `alternatives` on an attribute target, for rows marked by more than one attribute, and `marks="selection"`, for a highlight that marks a state and so also shows on disabled rows and after a touch. Props are unchanged, and Effect UI components are unchanged.
