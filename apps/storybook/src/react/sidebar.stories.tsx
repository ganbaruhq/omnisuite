import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  IconChevronRight,
  IconFolder,
  IconHome,
  IconInbox,
  IconStar,
  IconTrash,
} from "@tabler/icons-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuCollapsible,
  SidebarMenuCollapsibleContent,
  SidebarMenuCollapsibleTrigger,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
  SidebarRail,
} from "@omnisuite/ui/components/sidebar";

const meta = {
  title: "React/Components/Sidebar",
  parameters: { layout: "fullscreen", docs: { story: { inline: false, height: "480px" } } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Navigation: Story = {
  render: () => (
    <SidebarProvider defaultOpen={true}>
      <Sidebar side="left">
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton>Collections</SidebarMenuButton>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton isActive href="#all">
                        All collections
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton href="#favorites">Favorites</SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger />
        </header>
        <div className="p-6">
          <p className="text-sm">Resize or collapse the sidebar.</p>
        </div>
      </SidebarInset>
    </SidebarProvider>
  ),
};
export const Collapsed: Story = {
  render: () => (
    <SidebarProvider defaultOpen={false}>
      <Sidebar side="left">
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton>Collections</SidebarMenuButton>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton isActive href="#all">
                        All collections
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton href="#favorites">Favorites</SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger />
        </header>
        <div className="p-6">
          <p className="text-sm">Resize or collapse the sidebar.</p>
        </div>
      </SidebarInset>
    </SidebarProvider>
  ),
};
export const Right: Story = {
  render: () => (
    <SidebarProvider defaultOpen={true}>
      <Sidebar side="right">
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton>Collections</SidebarMenuButton>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton isActive href="#all">
                        All collections
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton href="#favorites">Favorites</SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger />
        </header>
        <div className="p-6">
          <p className="text-sm">Resize or collapse the sidebar.</p>
        </div>
      </SidebarInset>
    </SidebarProvider>
  ),
};

const collectionLinks = [
  { title: "All collections", href: "#all", icon: IconFolder },
  { title: "Favorites", href: "#favorites", icon: IconStar },
  { title: "Archived", href: "#archived", icon: IconTrash },
];

/**
 * A sub-menu in an icon rail. Collapsed, the parent is highlighted while one of its
 * sub-items is the current page, and its sub-items open beside the rail on hover.
 * Expanded, they fold under the parent.
 */
export const IconRailSubMenu: Story = {
  render: () => (
    <SidebarProvider defaultOpen={false}>
      <Sidebar side="left" collapsible="icon">
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Home" render={<a href="#home" />}>
                    <IconHome />
                    <span>Home</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Inbox" render={<a href="#inbox" />}>
                    <IconInbox />
                    <span>Inbox</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuCollapsible active defaultOpen>
                  <SidebarMenuCollapsibleTrigger>
                    <IconFolder />
                    <span>Collections</span>
                    <IconChevronRight className="ml-auto transition-transform group-data-open/collapsible:rotate-90 group-data-[collapsible=icon]:hidden" />
                  </SidebarMenuCollapsibleTrigger>
                  <SidebarMenuCollapsibleContent label="Collections">
                    {collectionLinks.map((link) => {
                      const current = link.href === "#favorites";
                      return (
                        <SidebarMenuSubItem key={link.href}>
                          <SidebarMenuSubButton
                            isActive={current}
                            href={link.href}
                            aria-current={current ? "page" : undefined}
                            // Stands in for a client router, which handles the click itself.
                            onClick={(event) => event.preventDefault()}
                          >
                            <link.icon />
                            <span>{link.title}</span>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      );
                    })}
                  </SidebarMenuCollapsibleContent>
                </SidebarMenuCollapsible>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger />
        </header>
        <div className="p-6">
          <p className="text-sm">Hover Collections, then expand the sidebar.</p>
        </div>
      </SidebarInset>
    </SidebarProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    const parent = await canvas.findByRole("button", { name: "Collections" });
    await expect(parent).toHaveAttribute("data-active");

    await userEvent.hover(parent);
    const flyout = await page.findByRole("navigation", { name: "Collections" });
    await expect(within(flyout).getByRole("link", { name: "Favorites" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await userEvent.click(within(flyout).getByRole("link", { name: "Archived" }));
    await waitFor(() =>
      expect(page.queryByRole("navigation", { name: "Collections" })).not.toBeInTheDocument(),
    );

    await userEvent.click(canvas.getByRole("button", { name: "Toggle Sidebar" }));
    const inline = await canvas.findByRole("link", { name: "Favorites" });
    await expect(inline).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByRole("button", { name: "Collections" })).not.toHaveAttribute(
      "data-active",
    );
  },
};
