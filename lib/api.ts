// API helper — talks to chahida-server (Express) when it is running.
// If the server is offline, callers fall back to seed/local data,
// so the preview always works.
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function apiFetch(path: string, init?: RequestInit) {
  // Send the login token (if any) so admin-only routes accept the request.
  let token: string | null = null;
  try {
    token = localStorage.getItem("chahida-token");
  } catch {}
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `API ${res.status}`);
  return data;
}
