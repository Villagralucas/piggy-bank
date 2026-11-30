"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/password-input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AuthShell } from "@/components/auth-shell";
import { CircleCheck, KeyRound, ShieldCheck, Sparkles } from "lucide-react";

const MIN_LENGTH = 6;

function translate(message: string) {
  if (/different from the old password/i.test(message)) {
    return "La contraseña nueva tiene que ser distinta de la anterior.";
  }
  if (/at least/i.test(message) || /weak/i.test(message)) {
    return `La contraseña es muy débil. Usá al menos ${MIN_LENGTH} caracteres.`;
  }
  if (/session/i.test(message)) {
    return "El enlace venció. Pedí uno nuevo desde “¿Olvidaste tu contraseña?”.";
  }
  return message;
}

export function NewPasswordForm({ email }: { email: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== repeat) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) {
      setError(translate(error.message));
      return;
    }

    setDone(true);
  }

  return (
    <AuthShell
      eyebrow="Recuperar acceso"
      title="Elegí una contraseña nueva y seguí donde estabas."
      description="Una vez guardada, la usás para entrar desde cualquier dispositivo."
      features={[{ icon: ShieldCheck, text: "Tus datos son solo tuyos, protegidos por usuario." }, { icon: Sparkles, text: "Tus movimientos y metas quedan como estaban." }]}
    >
      <Card className="w-full max-w-md rounded-3xl bg-card/95 shadow-2xl backdrop-blur-xl [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(9)]">
        <CardHeader className="justify-items-center gap-2 text-center">
          <span className="mb-2 grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            {done ? (
              <CircleCheck className="size-6" aria-hidden="true" />
            ) : (
              <KeyRound className="size-6" aria-hidden="true" />
            )}
          </span>
          <CardTitle className="font-heading text-3xl tracking-tight">
            {done ? "Listo, contraseña cambiada" : "Nueva contraseña"}
          </CardTitle>
          <CardDescription>
            {done
              ? "Ya podés usarla la próxima vez que inicies sesión."
              : email
                ? `Para la cuenta ${email}.`
                : "Elegí la contraseña que vas a usar para entrar."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {done ? (
            <Button
              className="h-11 w-full text-base"
              onClick={() => {
                router.push("/dashboard");
                router.refresh();
              }}
            >
              Ir a mi panel
            </Button>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="password">Contraseña nueva</Label>
                <PasswordInput
                  id="password"
                  className="h-11"
                  required
                  autoFocus
                  autoComplete="new-password"
                  minLength={MIN_LENGTH}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">Mínimo {MIN_LENGTH} caracteres.</p>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="repeat">Repetila</Label>
                <PasswordInput
                  id="repeat"
                  className="h-11"
                  required
                  autoComplete="new-password"
                  minLength={MIN_LENGTH}
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value)}
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={loading} className="mt-2 h-11 w-full text-base">
                {loading ? "Guardando..." : "Guardar contraseña"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  );
}
