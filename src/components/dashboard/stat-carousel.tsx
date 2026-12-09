"use client";

import { Children, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The summary cards. On phones they sit in one row you swipe sideways, two
 * cards of the same width per screen (so they line up with the page margins),
 * with dots below that show which pair you're on. From lg up it's the usual
 * grid: 2 columns, 4 on xl.
 */
export function StatCarousel({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const pages = Math.ceil(Children.count(children) / 2);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return setPage(0);
      setPage(Math.round((el.scrollLeft / max) * (pages - 1)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [pages]);

  function goTo(i: number) {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ left: (el.scrollWidth - el.clientWidth) * (i / Math.max(pages - 1, 1)), behavior: "smooth" });
  }

  return (
    <div className="flex flex-col gap-2 lg:gap-0">
      <div
        ref={ref}
        className={cn(
          // Phones: horizontal, snapping by pairs. The scroll box reaches the
          // screen edges and below the cards (padding + negative margin) so the
          // cards' soft shadow isn't cut off; the cards still line up with the
          // page margins.
          "-mx-4 -mt-1 -mb-10 grid snap-x snap-mandatory auto-cols-[calc((100%-0.75rem)/2)] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain px-4 pt-1 pb-10 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:snap-start",
          // Desktop: back to the grid.
          "lg:m-0 lg:auto-cols-auto lg:p-0 lg:grid-flow-row lg:grid-cols-2 lg:gap-4 lg:overflow-visible xl:grid-cols-4"
        )}
      >
        {children}
      </div>
      {pages > 1 && (
        <div className="relative flex justify-center gap-1.5 lg:hidden">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Ver tarjetas ${i * 2 + 1} y ${i * 2 + 2}`}
              aria-current={i === page}
              onClick={() => goTo(i)}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === page ? "w-4 bg-primary" : "w-1.5 bg-muted-foreground/30"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
