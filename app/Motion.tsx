"use client";

import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type SVGProps,
} from "react";
import { MotionConfig } from "motion/react";

import { fmt, fmtP } from "./stat-calc";

const preference = "(prefers-reduced-motion: reduce)";
function subscribe(refresh: () => void) {
  const media = window.matchMedia(preference);
  media.addEventListener("change", refresh);
  return () => media.removeEventListener("change", refresh);
}
function useReduced() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(preference).matches,
    () => true,
  );
}

export function MotionRoot({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export const glide = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6, pointerEvents: "none" as const },
  transition: { duration: 0.2 },
};
export const spring = { type: "spring", stiffness: 380, damping: 32 } as const;

export function Readout({
  value: input,
  digits = 2,
  probability = false,
}: {
  value: number | null | undefined;
  digits?: number;
  probability?: boolean;
}) {
  const reduced = useReduced();
  const value = input ?? NaN;
  const node = useRef<HTMLSpanElement>(null);
  const previous = useRef(value);
  const final = probability ? fmtP(value) : fmt(value, digits);
  useEffect(() => {
    const element = node.current;
    const from = previous.current;
    previous.current = value;
    if (!element) return;
    if (
      reduced ||
      from === value ||
      !Number.isFinite(from) ||
      !Number.isFinite(value)
    ) {
      element.textContent = final;
      return;
    }
    let cancelled = false;
    let frame = 0;
    import("ola")
      .then(({ default: Ola }) => {
        if (cancelled) return;
        const number = Ola(from, 220);
        number.set(value);

        function tick() {
          const current = number.value;
          previous.current = current;
          if (element)
            element.textContent = probability
              ? fmtP(current)
              : fmt(current, digits);
          if (current !== value) frame = requestAnimationFrame(tick);
        }
        tick();
      })
      .catch(() => {
        if (!cancelled) element.textContent = final;
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [value, digits, probability, reduced, final]);
  return <span ref={node}>{final}</span>;
}

export function DrawPath(props: SVGProps<SVGPathElement>) {
  const ref = useRef<SVGPathElement>(null);
  const reduced = useReduced();
  useEffect(() => {
    const path = ref.current;
    if (!path || reduced) return;
    let disposed = false;
    let cancel: (() => void) | undefined;
    import("animejs").then(({ animate }) => {
      if (disposed) return;
      const length = path.getTotalLength();
      const clear = () => {
        path.style.removeProperty("stroke-dasharray");
        path.style.removeProperty("stroke-dashoffset");
      };
      path.style.strokeDasharray = String(length);
      const animation = animate(path, {
        strokeDashoffset: [length, 0],
        duration: 260,
        ease: "outQuad",
        onComplete: clear,
      });
      cancel = () => {
        animation.cancel();
        clear();
      };
    });
    return () => {
      disposed = true;
      cancel?.();
    };
  }, [reduced]);
  return <path {...props} ref={ref} />;
}
