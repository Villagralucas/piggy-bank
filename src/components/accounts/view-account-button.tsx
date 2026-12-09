"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { selectAccount } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";

/** Picks this account in the switcher and goes to the Resumen to see only its numbers. */
export function ViewAccountButton({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (active) {
    return <span className="text-xs font-medium text-primary">Estás viendo esta cuenta</span>;
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="-ml-2 h-7 w-fit px-2 text-xs"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          try {
            await selectAccount(id);
            router.push("/dashboard");
          } catch {
            toast.error("No se pudo cambiar de cuenta");
          }
        })
      }
    >
      <Eye className="size-3.5" />
      Ver solo esta
    </Button>
  );
}
