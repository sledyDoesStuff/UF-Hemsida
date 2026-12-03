"use client";

import * as React from "react";

const noopSubscribe = () => () => {};

/**
 * Renders children at a fixed desktop width and zooms them down to fit the
 * container – a miniature of how the storefront looks on a computer.
 */
export function PreviewFrame({
  children,
  width = 1100,
  path,
}: {
  children: React.ReactNode;
  width?: number;
  /** Shown in the fake address bar after the current host, e.g. "/uf/ecowrap-uf". */
  path: string;
}) {
  const host = React.useSyncExternalStore(
    noopSubscribe,
    () => window.location.host,
    () => "",
  );
  const ref = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(0.45);

  React.useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(Math.min(1, entry.contentRect.width / width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div className="overflow-hidden rounded-3xl border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b bg-secondary/60 px-4 py-2.5" aria-hidden>
        <span className="size-2.5 rounded-full bg-red-300" />
        <span className="size-2.5 rounded-full bg-amber-300" />
        <span className="size-2.5 rounded-full bg-emerald-300" />
        <span className="ml-2 min-w-0 flex-1 truncate rounded-full bg-card px-3 py-1 text-xs text-muted-foreground">
          {host}
          {path}
        </span>
      </div>
      <div ref={ref} className="max-h-[calc(100dvh-12rem)] overflow-y-auto overscroll-contain bg-background">
        <div style={{ width, zoom: scale }} className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
