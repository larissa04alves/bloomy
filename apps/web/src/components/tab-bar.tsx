"use client";

import {
  BarbellIcon,
  FirstAidKitIcon,
  FlowerLotusIcon,
  HeartbeatIcon,
  HouseIcon,
  type Icon,
  SmileyIcon,
} from "@phosphor-icons/react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@bloomy/ui/lib/utils";

const TABS: { href: Route; label: string; Icon: Icon }[] = [
  { href: "/home", label: "Hoje", Icon: HouseIcon },
  { href: "/corpo", label: "Corpo", Icon: HeartbeatIcon },
  { href: "/treino", label: "Treino", Icon: BarbellIcon },
  { href: "/mente", label: "Mente", Icon: SmileyIcon },
  { href: "/ciclo", label: "Ciclo", Icon: FlowerLotusIcon },
  { href: "/saude", label: "Saúde", Icon: FirstAidKitIcon },
];

export function TabBar({ showCycle }: { showCycle: boolean }) {
  const pathname = usePathname();
  const tabs = showCycle ? TABS : TABS.filter((t) => t.href !== "/ciclo");

  return (
    // Altura zero no fluxo: a ilha fica presa no fundo da tela e o conteúdo passa por trás dela,
    // em vez de parar onde o menu começa. O respiro no fim da página vem do `main` do layout.
    <nav className="sticky bottom-0 z-10 h-0">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] tablet:px-6 tablet:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto flex w-full items-stretch justify-around rounded-full border border-white/70 bg-white/85 p-1.5 shadow-island backdrop-blur-xl tablet:max-w-130">
          {tabs.map(({ href, label, Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className="flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5"
              >
                <span
                  className={cn(
                    "grid h-7 w-12 place-items-center rounded-full",
                    active && "bg-lilac-tint",
                  )}
                >
                  <Icon
                    size={22}
                    weight={active ? "fill" : "regular"}
                    className={active ? "text-lilac-deep" : "text-nav-inactive"}
                  />
                </span>
                <span
                  className={
                    active
                      ? "text-xs font-extrabold text-lilac-deep"
                      : "text-xs font-semibold text-nav-inactive"
                  }
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
