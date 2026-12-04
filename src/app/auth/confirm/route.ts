import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Email confirmation link target. Uses token_hash + verifyOtp, which works
// even when the email is opened on another device or browser (unlike the
// PKCE "code" flow in /auth/callback, which needs the original browser).
//
// Supabase email templates must link to:
//   "Confirm signup":  {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
//   "Reset Password":  {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/nueva-contrasena
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(searchParams.get("next"));

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      return NextResponse.redirect(new URL(next, request.url));
    }
  }

  const failure = type === "recovery" ? "/recuperar?error=link" : "/login?error=confirm";
  return NextResponse.redirect(new URL(failure, request.url));
}

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard?bienvenida=1";
}
