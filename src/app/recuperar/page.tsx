import { ForgotPasswordForm } from "./forgot-password-form";

const LINK_ERROR =
  "El enlace para cambiar la contraseña venció o ya se usó. Pedí uno nuevo acá abajo.";

export default async function RecuperarPage({ searchParams }: PageProps<"/recuperar">) {
  const { error } = await searchParams;
  return <ForgotPasswordForm initialError={error === "link" ? LINK_ERROR : null} />;
}
