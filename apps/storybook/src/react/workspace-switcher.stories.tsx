import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
  Sidebar,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
} from "@omnisuite/ui/components/sidebar";
import {
  WorkspaceSwitcher,
  type WorkspaceOption,
} from "@omnisuite/ui/components/workspace-switcher";

const WORKSPACES: ReadonlyArray<WorkspaceOption> = [
  { id: "acme", name: "Acme Corp", plan: "Enterprise" },
  { id: "studio", name: "Design Studio", plan: "Pro" },
  { id: "sandbox", name: "Sandbox", plan: "Free" },
];

const meta = {
  title: "React/Components/Workspace switcher",
  parameters: { layout: "fullscreen", docs: { story: { inline: false, height: "320px" } } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <SidebarProvider defaultOpen={true}>
      <Sidebar side="left">
        <SidebarHeader className="h-14 justify-center px-3 py-0">
          <WorkspaceSwitcher workspaces={WORKSPACES} />
        </SidebarHeader>
      </Sidebar>
      <SidebarInset>
        <div className="p-6 text-sm">Select a workspace from the sidebar header.</div>
      </SidebarInset>
    </SidebarProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    const trigger = await canvas.findByRole("button", { name: "Workspaces: Acme Corp" });
    await userEvent.click(trigger);

    const nextOption = await page.findByRole("menuitem", { name: /Design Studio/ });
    await userEvent.click(nextOption);

    await expect(
      await canvas.findByRole("button", { name: "Workspaces: Design Studio" }),
    ).toBeInTheDocument();
  },
};
