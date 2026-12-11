---
"@omnisuite/ui": patch
---

`globals.css` loads Inter's Latin and Vietnamese letters from one bundled font file (98 KB) instead of three (221 KB). On some screens the separate files rendered at different heights, so "ờ" and "ạ" came out shorter than "o" and "a". The family is still `"Inter Variable"`, and other alphabets still load from Fontsource when used.
