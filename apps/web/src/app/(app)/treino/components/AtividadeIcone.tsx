import {
  BarbellIcon,
  BicycleIcon,
  LightningIcon,
  PersonSimpleRunIcon,
  PersonSimpleWalkIcon,
  SneakerMoveIcon,
  SwimmingPoolIcon,
} from "@phosphor-icons/react";

import type { ActivityIconKey } from "@/lib/activity-types";

const ICONS: Record<ActivityIconKey, typeof BarbellIcon> = {
  lightning: LightningIcon,
  run: PersonSimpleRunIcon,
  walk: PersonSimpleWalkIcon,
  barbell: BarbellIcon,
  bike: BicycleIcon,
  swim: SwimmingPoolIcon,
  generic: SneakerMoveIcon,
};

export function AtividadeIcone({ icon, size = 22 }: { icon: ActivityIconKey; size?: number }) {
  const Icon = ICONS[icon];
  return <Icon size={size} weight="fill" />;
}
