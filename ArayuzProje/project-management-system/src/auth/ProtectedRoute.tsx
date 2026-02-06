import { Navigate } from "react-router-dom";
import { getToken, getRole } from "./session";
import type { PropsWithChildren } from "react";

export default function ProtectedRoute({
  allow,
  children,
}: PropsWithChildren<{
  allow: Array<"Admin" | "Student">;
}>) {
  const token = getToken();
  const role = getRole();

  if (!token) return <Navigate to="/login" replace />;
  if (!role || !allow.includes(role)) return <Navigate to="/" replace />; 
  
  return <>{children}</>;
}
