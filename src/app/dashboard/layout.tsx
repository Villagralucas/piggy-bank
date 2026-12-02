import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DEMO_MODE, isDemo } from "@/lib/demo-mode";
import { Toaster } from "@/components/ui/sonner";
import { BottomNav, DashboardSidebar } from "@/components/dashboard-nav";
import { UserMenu } from "@/components/user-menu";
import { PiggyBank } from "lucide-react";
import { ConfirmProvider } from "@/components/confirm-dialog";
import { AppTour } from "@/components/tour/app-tour";


export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let userEmail: string | null = null;
  let tourSeen = false;
  const demo = await isDemo();

  if (!demo) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login");
    }

    userEmail = user.email ?? null;
    tourSeen = user.user_metadata?.tour_visto === true;
  }

  return (
    <ConfirmProvider>
    <div className="finance-shell">
      <DashboardSidebar
        footer={
          <div className="flex items-center gap-3 rounded-xl px-1">
            <UserMenu email={userEmail} demo={demo} />
            <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
              {demo ? "Demo" : userEmail}
            </span>
          </div>
        }
      />
      <div className="lg:pl-60">
        {/* Phones and tablets: logo + user menu on top, sections in the bottom bar. */}
        <header className="sticky top-0 z-30 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
                <PiggyBank className="size-5" aria-hidden="true" />
              </span>
              <span className="font-heading text-lg font-semibold leading-none tracking-tight">
                Piggy Bank
              </span>
            </Link>
            <div data-tour="user-menu">
              <UserMenu email={userEmail} demo={demo} />
            </div>
          </div>
        </header>
        {demo && (
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b bg-primary px-4 py-2 text-center text-sm font-medium text-primary-foreground">
            <span>Estás viendo una demo con datos de ejemplo.</span>
            {!DEMO_MODE && (
              <span className="flex gap-3">
                <a href="/demo/salir?to=signup" className="underline underline-offset-4">
                  Crear mi cuenta
                </a>
                <a href="/demo/salir" className="underline underline-offset-4 opacity-80">
                  Salir de la demo
                </a>
              </span>
            )}
          </div>
        )}
        <main className="mx-auto max-w-7xl px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:py-6">
          {children}
        </main>
      </div>
      <BottomNav />
      <AppTour seen={tourSeen} demo={demo} />
      <Toaster mobileOffset={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom))" }} />
    </div>
    </ConfirmProvider>
  );
}
