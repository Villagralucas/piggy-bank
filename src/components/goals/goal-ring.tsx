"use client";

import { useEffect, useRef, useState } from "react";
import { Check, PiggyBank } from "lucide-react";
import { cn } from "@/lib/utils";

const SPARKS = 12;

/**
 * Circular progress for a savings goal, with the piggy bank in the middle.
 * At 100% the piggy turns into a check, and the first time a goal gets there
 * it plays a short "¡Meta alcanzada!" burst. Reduced-motion users see the
 * final state without animation.
 */
export function GoalRing({
  pct,
  label,
  celebrateKey,
  size = 168,
  className,
}: {
  /** Progress from 0 to 100. */
  pct: number;
  /** Text under the icon, e.g. the saved amount. */
  label?: string;
  /** When set, the burst plays once per device for this key (e.g. the goal id). */
  celebrateKey?: string;
  size?: number;
  className?: string;
}) {
  const value = Math.max(0, Math.min(100, pct));
  const reached = value >= 100;

  // Start empty and fill on mount so the ring animates in.
  const [shown, setShown] = useState(0);
  const [celebrating, setCelebrating] = useState(false);
  const prev = useRef<number | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(value));
    return () => cancelAnimationFrame(id);
  }, [value]);

  useEffect(() => {
    const before = prev.current;
    prev.current = value;
    if (!reached) return;

    const storageKey = celebrateKey ? `meta-alcanzada:${celebrateKey}` : null;
    let seen = false;
    if (storageKey) {
      try {
        seen = localStorage.getItem(storageKey) === "1";
      } catch {}
    }
    // Celebrate when the goal just crossed 100% here, or the first time this
    // device sees it completed.
    const justReached = before !== null && before < 100;
    if (!justReached && (seen || !storageKey)) return;

    const start = setTimeout(() => {
      setCelebrating(true);
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, "1");
        } catch {}
      }
    }, 700);
    const end = setTimeout(() => setCelebrating(false), 3200);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, [value, reached, celebrateKey]);

  const stroke = Math.max(8, Math.round(size * 0.075));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - shown / 100);

  return (
    <div
      className={cn("relative grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={reached ? "Meta alcanzada" : `${Math.round(value)}% ahorrado`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-primary/15"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none"
        />
      </svg>

      {/* soft glow behind the icon once the goal is reached */}
      {reached && (
        <span
          aria-hidden="true"
          className="absolute inset-[18%] rounded-full bg-primary/15 blur-xl"
        />
      )}

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
        <span
          key={reached ? "check" : "piggy"}
          className={cn(
            "grid place-items-center text-primary",
            reached && "goal-pop",
          )}
        >
          {reached ? (
            <span
              className="grid place-items-center rounded-full bg-primary text-primary-foreground"
              style={{ width: size * 0.3, height: size * 0.3 }}
            >
              <Check
                style={{ width: size * 0.18, height: size * 0.18 }}
                strokeWidth={3}
              />
            </span>
          ) : (
            <PiggyBank
              className="goal-bob"
              style={{ width: size * 0.3, height: size * 0.3 }}
              strokeWidth={1.75}
            />
          )}
        </span>
        {reached ? (
          <span
            className="font-heading font-semibold text-primary"
            style={{ fontSize: Math.max(11, size * 0.075) }}
          >
            ¡Meta alcanzada!
          </span>
        ) : (
          label && (
            <span
              className="font-heading font-semibold tabular-nums"
              style={{ fontSize: Math.max(11, size * 0.09) }}
            >
              {label}
            </span>
          )
        )}
      </div>

      {celebrating && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 motion-reduce:hidden"
        >
          <span className="goal-ripple absolute inset-0 rounded-full border-2 border-primary" />
          {Array.from({ length: SPARKS }, (_, i) => (
            <span
              key={i}
              className="goal-spark absolute top-1/2 left-1/2 size-2 rounded-full bg-primary"
              style={
                {
                  "--angle": `${(360 / SPARKS) * i}deg`,
                  "--dist": `${size * (i % 2 ? 0.62 : 0.72)}px`,
                  animationDelay: `${(i % 3) * 60}ms`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
