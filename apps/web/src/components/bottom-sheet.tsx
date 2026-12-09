"use client";

import type { ReactNode } from "react";

import { Drawer } from "vaul";

import { IconChip } from "@/components/icon-chip";
import type { Tone } from "@/lib/tone";

export function BottomSheet({
  open,
  onOpenChange,
  title,
  subtitle,
  icon,
  tone,
  footer,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  icon: ReactNode;
  tone: Tone;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-[#2b2640]/42" />
        <Drawer.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-sheet max-w-105 flex-col rounded-t-sheet bg-white shadow-sheet outline-none"
        >
          <div className="mx-auto mt-2 mb-1 h-1.25 w-10 shrink-0 rounded-full bg-control-off" />
          <div className="flex shrink-0 items-center gap-3 px-5.5 pt-2">
            <IconChip tone={tone} icon={icon} />
            <div className="flex min-w-0 flex-col">
              <Drawer.Title className="font-display text-lg font-bold text-ink">
                {title}
              </Drawer.Title>
              {subtitle ? (
                <p className="text-xs font-semibold text-ink-read">{subtitle}</p>
              ) : null}
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5.5 pt-4 pb-2 scrollbar-none [&::-webkit-scrollbar]:hidden">
            {children}
          </div>
          {footer ? (
            <div className="px-5.5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {footer}
            </div>
          ) : null}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
