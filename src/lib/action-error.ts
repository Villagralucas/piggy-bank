/**
 * In production, Next.js/React hide the message of any error thrown inside a
 * server action: the browser only gets "Minified React error #441" (or
 * "An error occurred in the Server Components render..."). Actions that need
 * to show a reason to the user should return `{ error }` instead of throwing;
 * this turns whatever still slips through into something readable.
 */
export type ActionResult = { error?: string };

const MASKED = /Minified React error|Server Components render|digest/i;
const NETWORK = /Failed to fetch|NetworkError|Load failed/i;

export function errorMessage(err: unknown, fallback: string) {
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  if (!msg || MASKED.test(msg)) return `${fallback}. Probá de nuevo en un rato.`;
  if (NETWORK.test(msg)) return "No hay conexión. Revisá internet y probá de nuevo.";
  return msg;
}
