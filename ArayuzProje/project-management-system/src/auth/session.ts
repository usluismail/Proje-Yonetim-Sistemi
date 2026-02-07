// JWT payload'ı decode edip role'ü oku
function parseJwt(token: string): any {
  const base64Url = token.split(".")[1];
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split("")
      .map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
  return JSON.parse(jsonPayload);
}

export function setSession(token: string) {
  localStorage.setItem("token", token);
  try {
    const payload = parseJwt(token);
    if (payload?.role) localStorage.setItem("role", payload.role);
    if (payload?.name) localStorage.setItem("userName", payload.name);
  } catch { /* ignore */ }
}

export function getToken() {
  return localStorage.getItem("token");
}

export function getRole(): "Admin" | "Student" | null {
  return (localStorage.getItem("role") as any) ?? null;
}

export function getUserName(): string | null {
  return localStorage.getItem("userName");
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("userName");
}
