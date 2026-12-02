"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ArrowLeftRight,
  ArrowUpRight,
  CalendarSync,
  ChartPie,
  Compass,
  Ellipsis,
  FileUp,
  House,
  Moon,
  PiggyBank,
  Plus,
  Sun,
  Target,
  Wallet,
} from "lucide-react";
import type { DollarRates } from "@/lib/dollar";
import { DollarQuotes } from "@/components/dollar/dollar-quotes";
import { startTour } from "@/components/tour/app-tour";
import { cn } from "@/lib/utils";
import { QUICK_ADD_EVENT } from "@/components/quick-add-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type NavItem = {
  href: Route;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Resumen", short: "Inicio", icon: House },
  { href: "/dashboard/transactions", label: "Movimientos", short: "Movimientos", icon: ArrowLeftRight },
  { href: "/dashboard/recurring", label: "Fijos", short: "Fijos", icon: CalendarSync },
  { href: "/dashboard/accounts", label: "Cuentas", short: "Cuentas", icon: Wallet },
  { href: "/dashboard/goals", label: "Metas de ahorro", short: "Metas", icon: Target },
  { href: "/dashboard/reports", label: "Reportes", short: "Reportes", icon: ChartPie },
];

const byHref = (href: string) => NAV_ITEMS.find((i) => i.href === href)!;

/** Shown in the phone bar; the rest go under "Más". */
const BAR_LEFT = [byHref("/dashboard"), byHref("/dashboard/transactions")];
const BAR_RIGHT = [byHref("/dashboard/goals")];
const MORE = [byHref("/dashboard/recurring"), byHref("/dashboard/accounts"), byHref("/dashboard/reports")];

/** "nav-accounts" etc., used by the guided tour. */
function tourId(href: string) {
  return `nav-${href.split("/").pop()}`;
}

function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname.startsWith(href);
}

/**
 * Opens the "new transaction" form: in place on Resumen (where the dialog
 * lives), otherwise by going there with ?nuevo=gasto|ingreso.
 */
function AddLink({
  type = "expense",
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Link>, "href"> & { type?: "expense" | "income" }) {
  const pathname = usePathname();
  return (
    <Link
      {...props}
      href={type === "income" ? "/dashboard?nuevo=ingreso" : "/dashboard?nuevo=gasto"}
      data-tour={type === "expense" ? "agregar" : undefined}
      onClick={(e) => {
        if (pathname === "/dashboard") {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent(QUICK_ADD_EVENT, { detail: type }));
        }
      }}
      className={className}
    >
      {children}
    </Link>
  );
}

/** Section tabs on top, desktop only. */
export function TopNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Secciones" className="flex gap-1 rounded-full border bg-card p-1">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            data-tour={tourId(item.href)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"
            )}
          >
            <item.icon className="hidden size-4 xl:block" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SideLabel({ children }: { children: React.ReactNode }) {
  return <p className="px-3 pb-1.5 text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">{children}</p>;
}

const sideItem =
  "flex h-9 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";

/** Left sidebar with quick actions and tools, desktop only. Sections live in TopNav. */
export function DashboardSidebar({ rates }: { rates: DollarRates | null }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto border-r bg-card lg:flex">
      <Link href="/dashboard" className="flex h-16 shrink-0 items-center gap-3 px-5">
        <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
          <PiggyBank className="size-5" aria-hidden="true" />
        </span>
        <span className="font-heading text-lg font-semibold tracking-tight">Piggy Bank</span>
      </Link>

      <div className="flex flex-col gap-2 px-3 pt-3">
        <AddLink className="flex h-10 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
          <Plus className="size-4" aria-hidden="true" />
          Agregar movimiento
        </AddLink>
      </div>

      <div className="mt-6 px-3">
        <SideLabel>Atajos</SideLabel>
        <AddLink type="income" className={sideItem}>
          <ArrowUpRight className="size-[1.125rem]" aria-hidden="true" />
          Cargar un ingreso
        </AddLink>
        <Link href="/dashboard/transactions" className={sideItem}>
          <FileUp className="size-[1.125rem]" aria-hidden="true" />
          Importar o exportar
        </Link>
      </div>

      {rates && (
        <div className="mt-6 px-3">
          <SideLabel>Dólar hoy</SideLabel>
          <DollarQuotes rates={rates} className="grid-cols-1" />
        </div>
      )}

      <div className="mt-auto border-t px-3 py-3">
        {/* Both labels are rendered and CSS picks one, so the server HTML matches before the theme is known. */}
        <button type="button" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} className={sideItem}>
          <Moon className="size-[1.125rem] dark:hidden" aria-hidden="true" />
          <Sun className="hidden size-[1.125rem] dark:block" aria-hidden="true" />
          <span className="dark:hidden">Tema oscuro</span>
          <span className="hidden dark:inline">Tema claro</span>
        </button>
        <button type="button" onClick={startTour} className={sideItem}>
          <Compass className="size-[1.125rem]" aria-hidden="true" />
          Ver recorrido
        </button>
      </div>
    </aside>
  );
}

/** Bottom tab bar with a raised "+" in the middle, phones and tablets only. */
export function BottomNav() {
  const pathname = usePathname();
  const moreActive = MORE.some((i) => isActive(pathname, i.href));

  const tab = (item: NavItem) => {
    const active = isActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        data-tour={tourId(item.href)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium transition-colors",
          active ? "text-primary" : "text-muted-foreground"
        )}
      >
        <item.icon className="size-[1.375rem]" aria-hidden="true" />
        {item.short}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
    >
      <div className="mx-auto flex h-16 max-w-md items-stretch">
        {BAR_LEFT.map(tab)}
        <div className="flex flex-1 items-start justify-center">
          <AddLink
            aria-label="Agregar movimiento"
            className="-mt-5 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 ring-4 ring-background transition-transform active:scale-95"
          >
            <Plus className="size-6" aria-hidden="true" />
          </AddLink>
        </div>
        {BAR_RIGHT.map(tab)}
        <DropdownMenu>
          <DropdownMenuTrigger
            data-tour="nav-more nav-accounts nav-recurring nav-reports"
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium outline-none transition-colors",
              moreActive ? "text-primary" : "text-muted-foreground"
            )}
          >
            <Ellipsis className="size-[1.375rem]" aria-hidden="true" />
            Más
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" sideOffset={10} className="w-52">
            {MORE.map((item) => (
              <DropdownMenuItem
                key={item.href}
                className={cn("gap-3 px-3 py-2.5", isActive(pathname, item.href) && "text-primary")}
                render={<Link href={item.href} />}
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}
