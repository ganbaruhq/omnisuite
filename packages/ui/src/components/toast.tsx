"use client";
import * as React from "react";
import * as ToastPrimitive from "@ui-sdk/react/toast";
import { cn } from "cn";
import { Button } from "@omnisuite/ui/components/button";
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from "@omnisuite/ui/components/avatar";
import { textVariants } from "@omnisuite/ui/components/text";
import { toastCloseClasses, toastIconClasses } from "@omnisuite/ui/lib/recipes/toast";
import {
  IconX,
  IconCircleCheck,
  IconInfoCircle,
  IconAlertTriangle,
  IconAlertOctagon,
  IconLoader,
} from "@tabler/icons-react";

const toast = ToastPrimitive.toast;
const createToaster = ToastPrimitive.createToaster;

function Toast({ className, ...props }: React.ComponentProps<typeof ToastPrimitive.Toast>) {
  return (
    <ToastPrimitive.Toast
      className={cn(
        "absolute inset-x-0 bottom-0 h-(--toast-height) w-full overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg outline-none select-none [z-index:calc(100-var(--toast-index))] [translate:var(--toast-swipe-x,0px)_calc(var(--toast-index)*-0.75rem+var(--toast-swipe-y,0px))] [scale:calc(1-var(--toast-index)*0.05)] transition-[translate,scale,opacity,height] duration-250 data-expanded:scale-100 data-expanded:[translate:var(--toast-swipe-x,0px)_calc(var(--toast-offset)*-1-var(--toast-index)*0.75rem+var(--toast-swipe-y,0px))] data-starting-style:opacity-0 data-starting-style:translate-y-full data-ending-style:opacity-0 data-ending-style:translate-y-full data-swiping:transition-none motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

function ToastTitle({
  className,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.ToastTitle>) {
  return (
    <ToastPrimitive.ToastTitle
      className={cn(textVariants({ variant: "body" }), "font-semibold break-words", className)}
      {...props}
    />
  );
}

function ToastDescription({
  className,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.ToastDescription>) {
  return (
    <ToastPrimitive.ToastDescription
      className={cn(textVariants({ variant: "secondary" }), "break-words", className)}
      {...props}
    />
  );
}

function ToastAction(props: React.ComponentProps<typeof ToastPrimitive.ToastAction>) {
  return (
    <ToastPrimitive.ToastAction render={<Button variant="outline" size="default" />} {...props} />
  );
}

function ToastClose({
  children,
  className,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.ToastClose>) {
  return (
    <ToastPrimitive.ToastClose
      render={<Button variant="ghost" size="icon-sm" />}
      className={cn(toastCloseClasses, className)}
      {...props}
    >
      {children ?? (
        <>
          <IconX />
          <span className="sr-only">Close</span>
        </>
      )}
    </ToastPrimitive.ToastClose>
  );
}

function ToastIcon({
  type,
  icon: customIcon,
}: {
  type: string | undefined;
  icon?: React.ReactNode;
}) {
  let icon: React.ReactNode = <IconInfoCircle aria-hidden="true" />;

  if (type === "success") {
    icon = <IconCircleCheck aria-hidden="true" />;
  }

  if (type === "info") {
    icon = <IconInfoCircle aria-hidden="true" />;
  }

  if (type === "warning") {
    icon = <IconAlertTriangle aria-hidden="true" />;
  }

  if (type === "error") {
    icon = <IconAlertOctagon aria-hidden="true" />;
  }

  if (type === "loading") {
    icon = <IconLoader className="animate-spin motion-reduce:animate-none" aria-hidden="true" />;
  }

  return (
    <span data-slot="toast-icon" aria-hidden="true" className={toastIconClasses}>
      {customIcon ?? icon}
    </span>
  );
}

function ToastAvatar({ data }: { data: unknown }) {
  if (
    !data ||
    typeof data !== "object" ||
    !("variant" in data) ||
    data.variant !== "avatar" ||
    !("avatar" in data)
  )
    return null;
  const avatar = data.avatar;
  if (
    !avatar ||
    typeof avatar !== "object" ||
    !("src" in avatar) ||
    typeof avatar.src !== "string" ||
    !("alt" in avatar) ||
    typeof avatar.alt !== "string" ||
    !("fallback" in avatar) ||
    typeof avatar.fallback !== "string"
  )
    return null;
  return (
    <Avatar size="lg">
      <AvatarImage src={avatar.src} alt={avatar.alt} />
      <AvatarFallback>{avatar.fallback}</AvatarFallback>
      <AvatarBadge className="bg-success-foreground" aria-label="Online" />
    </Avatar>
  );
}

function Toaster({ toaster = toast, ...props }: Omit<ToastPrimitive.ToastRegionProps, "children">) {
  return (
    <ToastPrimitive.ToastRegion
      toaster={toaster}
      side="bottom"
      align="end"
      className="fixed right-4 bottom-4 h-(--toast-front-height) w-[calc(100%-2rem)] max-w-sm outline-none data-expanded:h-[calc(var(--toast-stack-height)+(var(--toast-count)-1)*0.75rem)]"
      {...props}
    >
      {(item) => {
        const data = item.data;
        const customIcon =
          data !== null &&
          typeof data === "object" &&
          "icon" in data &&
          React.isValidElement(data.icon)
            ? data.icon
            : undefined;
        const variant =
          data !== null && typeof data === "object" && "variant" in data ? data.variant : undefined;
        return (
          <Toast>
            <div className="relative flex items-start gap-4 p-(--surface-padding) pr-10">
              {variant === "avatar" ? (
                <ToastAvatar data={data} />
              ) : (
                variant !== "no-icon" && <ToastIcon type={item.type} icon={customIcon} />
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <ToastTitle />
                {data !== null &&
                  typeof data === "object" &&
                  "date" in data &&
                  typeof data.date === "string" && (
                    <span className={textVariants({ variant: "secondary", size: "xs" })}>
                      {data.date}
                    </span>
                  )}
                <ToastDescription />
                {item.action && <ToastAction className="mt-3 self-start px-3" />}
              </div>
              <ToastClose className="absolute top-3 right-3" />
            </div>
          </Toast>
        );
      }}
    </ToastPrimitive.ToastRegion>
  );
}

export {
  Toaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastTitle,
  createToaster,
  toast,
};
