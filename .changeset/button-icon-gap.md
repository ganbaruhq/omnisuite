---
"@omnisuite/ui": patch
---

`Button` sits its icon closer to the label on the compact sizes, following shadcn's base-nova spacing for the same heights: `xs` and `sm` use `gap-1` (4px), `default` and `md` use `gap-1.5` (6px). `lg` keeps `gap-2`, as new-york-v4 does at 40px. Every size previously used an 8px gap (6px on `xs`), which read as loose beside a 16px icon on a 32px button.
