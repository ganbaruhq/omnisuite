---
"@omnisuite/ui": minor
---

`Sidebar` takes `expandOnHover`. With `collapsible="icon"` on a pointer device, hovering the collapsed rail expands the fixed sidebar over the page without moving `SidebarInset`, and `SidebarMenuButton` tooltips are not mounted. It opens after 40ms, closes 120ms after the pointer leaves, stays open while a popup inside it is open, ignores the trigger, touch and resizing, and does not reopen under a pointer that just collapsed it.
