import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@omnisuite/ui/components/chart";
import type { ChartConfig } from "@omnisuite/ui/components/chart";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";

const meta = { title: "React/Components/Chart" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const rooms = [
  { site: "Cầu Giấy", inUse: 8, free: 4 },
  { site: "Đống Đa", inUse: 6, free: 2 },
  { site: "Hà Đông", inUse: 3, free: 5 },
];

const config = {
  inUse: { label: "Đang dùng", color: "var(--chart-2)" },
  free: { label: "Còn trống", color: "var(--chart-1)" },
} satisfies ChartConfig;

export const Bars: Story = {
  render: () => (
    <ChartContainer config={config} className="min-h-52 w-140">
      <BarChart accessibilityLayer data={rooms}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="site" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="inUse" stackId="rooms" fill="var(--color-inUse)" />
        <Bar dataKey="free" stackId="rooms" fill="var(--color-free)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  ),
};

export const Donut: Story = {
  render: () => (
    <ChartContainer config={config} className="aspect-square min-h-60 w-60">
      <PieChart accessibilityLayer>
        <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
        <Pie
          data={[
            { key: "inUse", value: 17 },
            { key: "free", value: 11 },
          ]}
          dataKey="value"
          nameKey="key"
          innerRadius={60}
        >
          <Cell fill="var(--color-inUse)" />
          <Cell fill="var(--color-free)" />
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="key" />} />
      </PieChart>
    </ChartContainer>
  ),
};
