"use client";

import type { ReactNode } from "react";

import { cn } from "@bloomy/ui/lib/utils";

import { type Layout, useLayout } from "@/lib/use-layout";

export function WideFrame({ children }: { children: ReactNode }) {
  const layout = useLayout();
  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-1 flex-col",
        layout === "portrait" && "max-w-190",
        layout === "landscape" && "max-w-275",
      )}
    >
      {children}
    </div>
  );
}

export function ByLayout({ phone, portrait, landscape }: Record<Layout, ReactNode>) {
  const layout = useLayout();
  return <>{{ phone, portrait, landscape }[layout]}</>;
}

export function Columns({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("grid items-start gap-5", className)}>{children}</div>;
}

export function Column({ children }: { children: ReactNode }) {
  // min-w-0: um texto longo de um card não pode alargar a coluna da grade.
  return <div className="flex min-w-0 flex-col gap-4">{children}</div>;
}
