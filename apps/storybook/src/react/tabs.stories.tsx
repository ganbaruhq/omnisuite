import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@omnisuite/ui/components/tabs";
const entries = [
  { value: "overview", label: "Overview", panel: "12 collections, 3 shared with guests." },
  { value: "members", label: "Members", panel: "8 members and 2 pending invitations." },
  { value: "billing", label: "Billing", panel: "Team plan, renews on 1 January." },
];
type Example = "Default" | "Line" | "Vertical" | "Disabled";
const draw = (example: Example, size: "xs" | "sm" | "default" | "md" | "lg" = "default") => (
  <Tabs
    key={size}
    defaultValue="overview"
    orientation={example === "Vertical" ? "vertical" : "horizontal"}
    className="w-96"
  >
    <TabsList variant={example === "Line" ? "line" : "default"} size={size} aria-label="Workspace">
      {entries.map((entry) => (
        <TabsTrigger
          key={entry.value}
          value={entry.value}
          disabled={example === "Disabled" && entry.value === "billing"}
        >
          {entry.label}
        </TabsTrigger>
      ))}
    </TabsList>
    {entries.map((entry) => (
      <TabsContent key={entry.value} value={entry.value}>
        {entry.panel}
      </TabsContent>
    ))}
  </Tabs>
);
const meta = { title: "React/Components/Tabs" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { render: () => draw("Default") };
export const Line: Story = { render: () => draw("Line") };
export const Vertical: Story = { render: () => draw("Vertical") };
export const Disabled: Story = { render: () => draw("Disabled") };
export const Sizes: Story = {
  render: () => (
    <div className="grid gap-6">
      {(["xs", "sm", "default", "md", "lg"] as const).map((size) => draw("Default", size))}
    </div>
  ),
};
