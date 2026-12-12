"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";

/** Preserve the table's own semantics and add a keyboard stop only when needed. */
export default function ScrollRegion({ children, ...props }: ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const region = ref.current;
    if (!region) return;
    const observer = new ResizeObserver(() => {
      setWide(region.scrollWidth > region.clientWidth + 1);
    });
    observer.observe(region);
    for (const child of region.children) observer.observe(child);
    return () => observer.disconnect();
  }, [children]);

  return (
    <>
      {wide && <div className="scroll-hint">↔ Прокрутка по горизонтали</div>}
      <div {...props} ref={ref} tabIndex={wide ? 0 : undefined}>
        {children}
      </div>
    </>
  );
}
