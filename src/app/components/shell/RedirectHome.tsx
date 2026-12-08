import { Navigate } from "react-router";

/** Unknown paths end on the home page (replaces the history entry, so "back" does not loop). */
export function RedirectHome() {
  return <Navigate to="/" replace />;
}
