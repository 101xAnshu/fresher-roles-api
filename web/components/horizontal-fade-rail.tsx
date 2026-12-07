"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export function HorizontalFadeRail({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update, children]);

  const maskImage =
    edges.left && edges.right
      ? "linear-gradient(to right, transparent 0px, black 16px, black calc(100% - 16px), transparent 100%)"
      : edges.left
        ? "linear-gradient(to right, transparent 0px, black 16px, black 100%)"
        : edges.right
          ? "linear-gradient(to right, black 0px, black calc(100% - 16px), transparent 100%)"
          : undefined;

  return (
    <div
      ref={ref}
      onScroll={update}
      style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
      className={cn("no-scrollbar flex items-center overflow-x-auto", className)}
    >
      {children}
    </div>
  );
}
