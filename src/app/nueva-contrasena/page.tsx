import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { NewPasswordForm } from "./new-password-form";

// Reached from the reset email: /auth/confirm (or /auth/callback) verifies the
// link, opens a session and sends the user here to pick the new password.
export default async function NuevaContrasenaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/recuperar?error=link");

  return <NewPasswordForm email={user.email ?? ""} />;
}
