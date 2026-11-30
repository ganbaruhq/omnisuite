---
"@omnisuite/ui": patch
---

Remove the optional `@effect/ui`, `@effect/ui-kit` and `effect` peer dependencies. The published
package ships no Effect code and has no `./effect` export, so nothing in it imports them. They come
back as peers when the Effect components are published.
