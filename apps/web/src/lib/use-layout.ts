import { useSyncExternalStore } from "react";

export type Layout = "phone" | "portrait" | "landscape";

// TABLET_MEDIA precisa bater com a `@custom-variant tablet` do index.css.
export const TABLET_MEDIA = "(min-width: 48rem) and (min-height: 40rem)";
export const LANDSCAPE_MEDIA = "(min-width: 64rem) and (min-height: 40rem)";

function subscribe(onChange: () => void) {
  const queries = [TABLET_MEDIA, LANDSCAPE_MEDIA].map((q) => window.matchMedia(q));
  for (const q of queries) q.addEventListener("change", onChange);
  return () => {
    for (const q of queries) q.removeEventListener("change", onChange);
  };
}

function getSnapshot(): Layout {
  if (window.matchMedia(LANDSCAPE_MEDIA).matches) return "landscape";
  if (window.matchMedia(TABLET_MEDIA).matches) return "portrait";
  return "phone";
}

export function useLayout(): Layout {
  return useSyncExternalStore(subscribe, getSnapshot, () => "phone");
}
