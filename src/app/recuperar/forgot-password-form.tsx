"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AuthShell } from "@/components/auth-shell";
import { ArrowLeft, KeyRound, MailCheck, ShieldCheck, Sparkles } from "lucide-react";

export function ForgotPasswordForm({ initialError }: { initialError?: string | null }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    // If the "Reset Password" email template still uses {{ .ConfirmationURL }},
    // Supabase sends the user back here with a PKCE code. With the custom
    // template it goes through /auth/confirm (token_hash) instead.
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/nueva-contrasena`,
    });

    setLoading(false);

    if (error) {
      setError(
        error.status === 429
          ? "Pediste muchos correos seguidos. Esperá un rato y probá de nuevo."
          : error.message
      );
      return;
    }

    // Supabase answers OK even if the email isn't registered, so we never
    // reveal which addresses have an account.
    setSent(true);
  }

  return (
    <AuthShell
      eyebrow="Recuperar acceso"
      title="Volvé a entrar a tus cuentas en un minuto."
      description="Te mandamos un enlace a tu correo para que elijas una contraseña nueva."
      features={[{ icon: ShieldCheck, text: "El enlace es personal y se puede usar una sola vez." }, { icon: Sparkles, text: "Tus movimientos y metas quedan como estaban." }]}
    >
      <Card className="w-full max-w-md rounded-3xl bg-card/95 shadow-2xl backdrop-blur-xl [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(9)]">
        <CardHeader className="justify-items-center gap-2 text-center">
          <span className="mb-2 grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            {sent ? (
              <MailCheck className="size-6" aria-hidden="true" />
            ) : (
              <KeyRound className="size-6" aria-hidden="true" />
            )}
          </span>
          <CardTitle className="font-heading text-3xl tracking-tight">
            {sent ? "Revisá tu correo" : "¿Olvidaste tu contraseña?"}
          </CardTitle>
          <CardDescription>
            {sent
              ? `Si ${email} tiene una cuenta, te llega un mail con el enlace para cambiarla.`
              : "Escribí tu correo y te mandamos un enlace para crear una nueva."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="flex flex-col gap-3 text-center text-sm text-muted-foreground">
              <p>Puede tardar un par de minutos. Mirá también en spam o promociones.</p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Usar otro correo
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Correo</Label>
                <Input
                  id="email"
                  className="h-11"
                  type="email"
                  required
                  autoFocus
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={loading} className="mt-2 h-11 w-full text-base">
                {loading ? "Enviando..." : "Enviar enlace"}
              </Button>
            </form>
          )}
          <div className="mt-6 border-t pt-6 text-center text-sm">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Volver a iniciar sesión
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
