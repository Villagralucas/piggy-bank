"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Fire this event (or go to /dashboard?tour=1) to start the tour again. */
export const TOUR_EVENT = "pb:tour-start";
const DEMO_SEEN_KEY = "pb_tour_demo_visto";

export function startTour() {
  window.dispatchEvent(new Event(TOUR_EVENT));
}

interface Step {
  /** A name in a data-tour attribute; the first visible match is highlighted. */
  target?: string;
  title: string;
  body: string;
}

const STEPS: Step[] = [
  {
    title: "Te muestro la app en un minuto",
    body: "Son unos pocos pasos para que sepas dónde está cada cosa. Podés saltearlo cuando quieras y volver a verlo desde tu menú.",
  },
  {
    target: "nav-accounts",
    title: "1. Creá tus cuentas",
    body: "Empezá por acá (en el celu, dentro de «Más»): efectivo, banco, billetera virtual. Cada cuenta puede ser en pesos o en dólares, y los dólares se convierten solos con la cotización del día.",
  },
  {
    target: "agregar",
    title: "2. Cargá tus movimientos",
    body: "Cada gasto o ingreso se carga desde este botón. En el celu es el + verde del medio de la barra de abajo, siempre a mano.",
  },
  {
    target: "disponible",
    title: "3. Lo que te queda",
    body: "Este número es el saldo de la cuenta que estás mirando: con cuánto arrancó, más lo que entró, menos lo que gastaste. Si tenés varias, cambiás de cuenta con los botones de arriba.",
  },
  {
    target: "presupuesto",
    title: "4. Poné un presupuesto",
    body: "Definí cuánto querés gastar por mes en cada cuenta y vas a ver cuánto te queda. Te avisamos cuando llegás al 80%.",
  },
  {
    target: "categorias",
    title: "5. Límites por categoría",
    body: "También podés ponerle un tope a cada categoría de la cuenta (super, salidas, transporte…) y ver en qué se te va la plata.",
  },
  {
    target: "nav-recurring",
    title: "6. Gastos fijos",
    body: "Alquiler, servicios, suscripciones: cargalos una vez en Fijos (en el celu, dentro de «Más») y se agregan solos todos los meses.",
  },
  {
    target: "nav-transactions",
    title: "7. Todos tus movimientos",
    body: "Buscá y filtrá por mes, tipo o categoría. Desde ahí también podés importar un CSV o el reporte de Mercado Pago, y exportar todo.",
  },
  {
    target: "nav-goals",
    title: "8. Metas de ahorro",
    body: "Ponete un objetivo (las vacaciones, un fondo de emergencia) en una de tus cuentas y andá sumando aportes para ver cuánto te falta.",
  },
  {
    target: "user-menu",
    title: "¡Listo!",
    body: "Si te olvidás de algo, volvé a ver este recorrido desde tu menú, en “Ver recorrido”.",
  },
];

/**
 * First element with this data-tour value that is actually on screen (the nav
 * exists twice). data-tour can hold several names, like the phone's "Más" button.
 */
function findTarget(name: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-tour~="${name}"]`);
  for (const wrapper of all) {
    // A display:contents wrapper has no box of its own; use what it wraps.
    const el =
      getComputedStyle(wrapper).display === "contents"
        ? ((wrapper.firstElementChild as HTMLElement | null) ?? wrapper)
        : wrapper;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

type Rect = { top: number; left: number; width: number; height: number };
const PAD = 6;
const GAP = 12;

export function AppTour({ seen, demo }: { seen: boolean; demo: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [index, setIndex] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [cardPos, setCardPos] = useState<React.CSSProperties>({});
  const cardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const open = index !== null;
  const step = open ? STEPS[index] : null;

  // Auto-start the first time, and on /dashboard?tour=1 (from the user menu
  // on another page). Started on the next frame so the page has laid out.
  useEffect(() => {
    if (pathname !== "/dashboard") return;
    const params = new URLSearchParams(window.location.search);
    let shouldStart = params.get("tour") === "1";
    if (shouldStart) {
      router.replace("/dashboard", { scroll: false });
    } else {
      let alreadySeen = seen;
      if (demo) {
        try {
          alreadySeen = localStorage.getItem(DEMO_SEEN_KEY) === "1";
        } catch {
          alreadySeen = true;
        }
      }
      // The page may have opened the "new movement" form from the shortcut.
      shouldStart = !alreadySeen && !params.get("nuevo");
    }
    if (!shouldStart) return;
    const frame = requestAnimationFrame(() => setIndex(0));
    return () => cancelAnimationFrame(frame);
  }, [pathname, seen, demo, router]);

  useEffect(() => {
    function onStart() {
      if (pathname === "/dashboard") setIndex(0);
      else router.push("/dashboard?tour=1");
    }
    window.addEventListener(TOUR_EVENT, onStart);
    return () => window.removeEventListener(TOUR_EVENT, onStart);
  }, [pathname, router]);

  const finish = useCallback(() => {
    setIndex(null);
    setRect(null);
    if (demo) {
      try {
        localStorage.setItem(DEMO_SEEN_KEY, "1");
      } catch {}
    } else if (!seen) {
      createClient()
        .auth.updateUser({ data: { tour_visto: true } })
        .catch(() => {});
    }
  }, [demo, seen]);

  // Measure the highlighted element, and keep up with scroll/resize.
  useLayoutEffect(() => {
    if (!step) return;
    const el = step.target ? findTarget(step.target) : null;
    el?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!el) return setRect(null);
        const r = el.getBoundingClientRect();
        setRect({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
      });
    };
    measure();
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  // Place the card next to the highlight: below if it fits, else above,
  // else docked to the bottom of the screen.
  useLayoutEffect(() => {
    if (!open) return;
    const card = cardRef.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(360, vw - 32);
    const h = card?.offsetHeight ?? 200;
    if (!rect) {
      setCardPos({ width, left: (vw - width) / 2, top: Math.max(16, (vh - h) / 2) });
      return;
    }
    const left = Math.min(Math.max(16, rect.left + rect.width / 2 - width / 2), vw - width - 16);
    if (rect.top + rect.height + GAP + h <= vh - 16) {
      setCardPos({ width, left, top: rect.top + rect.height + GAP });
    } else if (rect.top - GAP - h >= 16) {
      setCardPos({ width, left, top: rect.top - GAP - h });
    } else {
      setCardPos({ width, left, bottom: 16 });
    }
  }, [open, rect, index]);

  useEffect(() => {
    if (!open) return;
    nextRef.current?.focus({ preventScroll: true });
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setIndex((i) => (i === null ? i : Math.min(STEPS.length - 1, i + 1)));
      if (e.key === "ArrowLeft") setIndex((i) => (i === null ? i : Math.max(0, i - 1)));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, finish]);

  if (!open || !step) return null;
  const isLast = index === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {/* Blocks clicks on the page while the tour is open. */}
      <div className={cn("absolute inset-0", !rect && "bg-black/55")} />
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-xl ring-2 ring-primary motion-safe:transition-all motion-safe:duration-300"
          style={{ ...rect, boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)" }}
        />
      )}
      <div
        ref={cardRef}
        className="absolute rounded-2xl border bg-popover p-5 text-popover-foreground shadow-xl motion-safe:transition-[top,left,bottom] motion-safe:duration-300"
        style={cardPos}
      >
        <button
          type="button"
          onClick={finish}
          aria-label="Cerrar recorrido"
          className="absolute top-3 right-3 grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>
        <p id="tour-title" className="pr-6 font-heading text-lg font-semibold tracking-tight">
          {step.title}
        </p>
        <p className="mt-1.5 text-sm text-muted-foreground">{step.body}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex gap-1" aria-label={`Paso ${index + 1} de ${STEPS.length}`}>
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={cn("h-1.5 rounded-full transition-all", i === index ? "w-4 bg-primary" : "w-1.5 bg-muted")}
              />
            ))}
          </div>
          <div className="flex gap-2">
            {index === 0 ? (
              <Button variant="ghost" size="sm" onClick={finish}>
                Saltear
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setIndex(index - 1)}>
                Atrás
              </Button>
            )}
            <Button ref={nextRef} size="sm" onClick={() => (isLast ? finish() : setIndex(index + 1))}>
              {index === 0 ? "Empezar" : isLast ? "Terminar" : "Siguiente"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
