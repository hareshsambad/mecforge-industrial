"use client";
import { useEffect, useState } from "react";
import { ApiError, api } from "./api";
import { Clients } from "./Clients";
import { Login } from "./Login";

export function Panel() {
  const [view, setView] = useState<"checking" | "login" | "clients">("checking");
  useEffect(() => {
    api("/auth/me").then(() => setView("clients")).catch(() => setView("login"));
  }, []);
  if (view === "checking") return <p className="admin-wait" role="status">Opening the panel</p>;
  if (view === "login") return <Login onDone={() => setView("clients")} />;
  return <Clients onExpired={() => setView("login")} />;
}
export const expired = (e: unknown) => e instanceof ApiError && e.status === 401;
