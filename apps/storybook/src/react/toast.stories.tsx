import { syncToast } from "./story-interactions";
import { AVATAR_IMAGE } from "./story-data";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@omnisuite/ui/components/button";
import { Toaster, toast } from "@omnisuite/ui/components/toast";
import { IconCube } from "@tabler/icons-react";

const meta = {
  title: "React/Components/Toast",
  decorators: [
    (Story) => (
      <>
        <Story />
        <Toaster />
      </>
    ),
  ],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const TYPES = ["success", "info", "warning", "error", "loading"] as const;

export const Default: Story = {
  render: () => (
    <Button
      variant="outline"
      onClick={() =>
        toast({
          title: "A new update is ready",
          description: "Explore the latest workspace tools and faster exports.",
          data: { variant: "icon", icon: <IconCube /> },
          action: { label: "View update" },
        })
      }
    >
      Show toast
    </Button>
  ),
};

export const Avatar: Story = {
  render: () => (
    <Button
      variant="outline"
      onClick={() =>
        toast({
          title: "Alex Morgan",
          description: "The collection is ready for your review. Let me know what you think!",
          data: {
            variant: "avatar",
            avatar: {
              src: AVATAR_IMAGE,
              alt: "Alex Morgan",
              fallback: "AM",
            },
            date: "2 mins ago",
          },
          action: { label: "View collection" },
        })
      }
    >
      Show avatar toast
    </Button>
  ),
};

export const NoIcon: Story = {
  render: () => (
    <Button
      variant="outline"
      onClick={() =>
        toast({
          title: "Collection archived",
          description: "You can find it in the archive for 30 days.",
          data: { variant: "no-icon" },
          action: { label: "Undo" },
        })
      }
    >
      Show toast without icon
    </Button>
  ),
};

export const Types: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {TYPES.map((type) => (
        <Button
          key={type}
          variant="outline"
          onClick={() => toast({ type, title: `${type} toast`, description: "Sync finished." })}
        >
          {type}
        </Button>
      ))}
    </div>
  ),
};

export const WithAction: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() => {
          toast({
            title: "Collection archived",
            action: {
              label: "Undo",
              // A promise keeps the toast open, and the button pending, until it settles.
              onAction: async () => {
                await new globalThis.Promise((resolve) => setTimeout(resolve, 1000));
                toast({ type: "success", title: "Collection restored" });
              },
            },
          });
        }}
      >
        Archive
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast({
            type: "success",
            title: "Đã chuyển buổi học",
            description:
              "IELTS Intensive Writing & Speaking K7: Phòng 203 · Thứ 6, 25/12/2026 · 18:00–20:00.",
            action: { label: "Hoàn tác", onAction: () => {} },
          })
        }
      >
        Move
      </Button>
    </div>
  ),
};

export const Promise: Story = {
  play: syncToast,
  render: () => (
    <Button
      variant="outline"
      onClick={() =>
        toast.promise(new globalThis.Promise((resolve) => setTimeout(resolve, 2000)), {
          loading: { title: "Syncing…" },
          success: { title: "Synced", description: "1,204 records updated." },
          error: { title: "Sync failed" },
        })
      }
    >
      Sync now
    </Button>
  ),
};
