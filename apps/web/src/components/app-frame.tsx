"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { cn } from "@bloomy/ui/lib/utils";

export const WIDE_ROUTES = [
  "/home",
  "/corpo",
  "/treino",
  "/mente",
  "/ciclo",
  "/saude",
] as const;

export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const wide = (WIDE_ROUTES as readonly string[]).includes(pathname);

  return (
    <div
      className={cn(
        "mx-auto flex min-h-dvh w-full max-w-105 flex-col bg-bg sm:shadow-device",
        wide && "tablet:max-w-none tablet:shadow-none",
      )}
    >
      {children}
    </div>
  );
}
