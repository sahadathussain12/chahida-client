// API helper — talks to chahida-server (Express).
// Errors carry the HTTP status when the server answered ("server said no");
// a network failure / timeout throws without a status ("server unreachable").
// Callers use that difference: unreachable may fall back to offline data,
// but a server rejection must be shown, never silently worked around.
export const API_URL =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").trim().replace(/\/$/, "");

export type ApiError = Error & { status?: number };
/** True when the server answered and rejected the request (4xx/5xx). */
export const isServerRejection = (err: unknown): err is ApiError =>
  typeof (err as ApiError | null)?.status === "number";

export async function apiFetch(
  path: string,
  init?: RequestInit & { timeoutMs?: number },
) {
  // Send the login token (if any) so account/admin routes accept the
  // request — this is also how checkout attaches the order to the account.
  let token: string | null = null;
  try {
    token = localStorage.getItem("chahida-token");
  } catch {}
  const { timeoutMs = 20000, signal, ...rest } = init ?? {};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", () => controller.abort(), { once: true });
  }
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(rest.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `API ${res.status}`) as ApiError;
      err.status = res.status;
      throw err;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}
