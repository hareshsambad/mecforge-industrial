"use client";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import type { PistonStage } from "@/lib/piston3d";
import { api } from "./api";

/** The piston on the login page is closed. The right password opens it. */
export function Login({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<PistonStage | null>(null);
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const { PistonStage } = await import("@/lib/piston3d");
        if (off || !canvas.current) return;
        const s = new PistonStage(canvas.current, { drag: "x", floor: { mirror: 0.34, shadow: 0.6 }, onDrag: () => { s.spin = 0; } });
        stage.current = s;
        await s.load("k102");
        if (off) return;
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) s.spin = 0.12;
        requestAnimationFrame(() => !off && setLive(true));
      } catch { /* the still picture stays */ }
    })();
    return () => { off = true; stage.current?.dispose(); stage.current = null; };
  }, []);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api("/auth/login", "POST", { email: f.get("email"), password: f.get("password") });
      const s = stage.current;
      if (!s || !live || matchMedia("(prefers-reduced-motion: reduce)").matches) return onDone();
      s.spin = 0;
      s.ease = 5;
      s.view("angle");
      s.set({ cut: 1 });
      setOpen(true);
      setTimeout(onDone, 1050);
    } catch (x) {
      setError((x as Error).message);
      setBusy(false);
    }
  };

  return (
    <main className={open ? "login is-open" : "login"}>
      <div className="login-side">
        <div className="login-piston">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/pistons/k102-large.webp" alt="" width={1000} height={1000} className={live ? "is-gone" : ""} />
          <canvas ref={canvas} className={live ? "is-ready" : ""} aria-hidden="true" />
        </div>
      </div>
      <form className="login-form" onSubmit={submit}>
        <Logo className="login-logo" />
        <h1>Client panel</h1>
        <label>Email<input name="email" type="email" autoComplete="username" required autoFocus /></label>
        <label>Password
          <span className="pass">
            <input name="password" type={show ? "text" : "password"} autoComplete="current-password" required />
            <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Hide" : "Show"}</button>
          </span>
        </label>
        <p className="login-error" role="alert">{error}</p>
        <button className="btn btn-main btn-big" disabled={busy}>{open ? "Opening" : busy ? "Checking" : "Log in"}</button>
      </form>
    </main>
  );
}
