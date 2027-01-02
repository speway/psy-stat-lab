"use client";

import { useSyncExternalStore } from "react";

const SERVER_YEAR = new Date().getFullYear();
const MAX_TIMEOUT_MS = 2_147_483_647;

function subscribeYear(onChange: () => void) {
  if (typeof window === "undefined") return () => {};

  let timerId: number | undefined;
  let lastYear = new Date().getFullYear();

  const check = () => {
    const current = new Date().getFullYear();
    if (current !== lastYear) {
      lastYear = current;
      onChange();
    }
  };

  const scheduleNext = () => {
    const now = new Date();
    const nextJan1 = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 1).getTime();
    const delay = Math.min(Math.max(nextJan1 - now.getTime(), 1000), MAX_TIMEOUT_MS);
    timerId = window.setTimeout(() => {
      check();
      scheduleNext();
    }, delay);
  };

  const onVisibility = () => {
    if (document.visibilityState === "visible") check();
  };

  scheduleNext();
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("focus", check);

  return () => {
    if (timerId !== undefined) window.clearTimeout(timerId);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("focus", check);
  };
}

function getClientYear(): number {
  return new Date().getFullYear();
}

function getServerYear(): number {
  return SERVER_YEAR;
}

export function useCurrentYear(): number {
  return useSyncExternalStore(subscribeYear, getClientYear, getServerYear);
}

export default function CurrentYear() {
  const year = useCurrentYear();
  return <span suppressHydrationWarning>{year}</span>;
}
