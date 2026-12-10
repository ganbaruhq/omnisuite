import { createElement as e } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vite-plus/test";
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "@omnisuite/ui/components/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@omnisuite/ui/components/sidebar";
import { Toolbar } from "@omnisuite/ui/components/toolbar";

// Every element's slot and classes, in document order.
const classes = (html: string) =>
  [...html.matchAll(/<([a-z]+)\s[^>]*>/g)].flatMap(([element, tag]) => {
    const className = /class="([^"]*)"/.exec(element)?.[1];
    const slot = /data-slot="([^"]*)"/.exec(element)?.[1] ?? "";
    return className === undefined ? [] : [`${tag}[${slot}]: ${className}`];
  });

it("preserves React class output for the avatar, toolbar and sidebar recipes", () => {
  expect(
    classes(
      renderToStaticMarkup(
        e(
          AvatarGroup,
          null,
          ...(["default", "sm", "lg", "40"] as const).map((size) =>
            e(
              Avatar,
              { key: size, size },
              e(AvatarFallback, { color: "purple" }, "AL"),
              e(AvatarBadge),
            ),
          ),
          e(AvatarGroupCount, null, "+3"),
        ),
      ),
    ),
  ).toMatchSnapshot("Avatar");
  expect(classes(renderToStaticMarkup(e(Toolbar)))).toMatchSnapshot("Toolbar");
  for (const defaultOpen of [true, false])
    expect(
      classes(
        renderToStaticMarkup(
          e(
            SidebarProvider,
            { defaultOpen },
            e(
              Sidebar,
              null,
              e(SidebarHeader),
              e(
                SidebarContent,
                null,
                e(
                  SidebarGroup,
                  null,
                  e(SidebarGroupLabel, null, "Pages"),
                  e(
                    SidebarGroupContent,
                    null,
                    e(
                      SidebarMenu,
                      null,
                      e(
                        SidebarMenuItem,
                        null,
                        e(SidebarMenuButton, { isActive: true }, "Home"),
                        e(SidebarMenuButton, { variant: "outline", size: "lg" }, "Big"),
                      ),
                    ),
                  ),
                ),
              ),
              e(SidebarFooter, null, "Footer"),
            ),
            e(Sidebar, { collapsible: "none" }),
            e(Sidebar, { side: "right", variant: "floating", collapsible: "icon" }),
            e(SidebarInset),
          ),
        ),
      ),
    ).toMatchSnapshot(defaultOpen ? "Sidebar expanded" : "Sidebar collapsed");
});

it("omits SidebarFooter when it has no children", () => {
  expect(renderToStaticMarkup(e(SidebarFooter))).toBe("");
  expect(renderToStaticMarkup(e(SidebarFooter, null, null, false))).toBe("");
  expect(renderToStaticMarkup(e(SidebarFooter, null, "Item"))).toContain(
    'data-slot="sidebar-footer"',
  );
});

it("only mounts SidebarMenuButton tooltips while the sidebar is collapsed", () => {
  const renderButton = (defaultOpen: boolean, collapsible: "icon" | "offcanvas" = "icon") =>
    renderToStaticMarkup(
      e(
        SidebarProvider,
        { defaultOpen },
        e(
          Sidebar,
          { collapsible },
          e(
            SidebarContent,
            null,
            e(
              SidebarMenu,
              null,
              e(SidebarMenuItem, null, e(SidebarMenuButton, { tooltip: "Home" }, "Home")),
            ),
          ),
        ),
      ),
    );

  const expanded = renderButton(true);
  expect(expanded).not.toContain('role="tooltip"');
  expect(expanded).not.toContain('data-slot="tooltip-trigger"');

  const collapsed = renderButton(false);
  expect(collapsed).toContain('role="tooltip"');

  // An off-canvas sidebar keeps its labels while hidden, so it needs no tooltips.
  expect(renderButton(false, "offcanvas")).not.toContain('data-slot="tooltip-trigger"');

  const hoverExpand = renderToStaticMarkup(
    e(
      SidebarProvider,
      { defaultOpen: false },
      e(
        Sidebar,
        { collapsible: "icon", expandOnHover: true },
        e(
          SidebarContent,
          null,
          e(
            SidebarMenu,
            null,
            e(SidebarMenuItem, null, e(SidebarMenuButton, { tooltip: "Home" }, "Home")),
          ),
        ),
      ),
    ),
  );
  expect(hoverExpand).not.toContain('role="tooltip"');
  expect(hoverExpand).not.toContain('data-slot="tooltip-trigger"');
});
