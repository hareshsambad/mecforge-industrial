"use client";
import { useEffect, useState } from "react";
export function IndiaTime() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "long", hour: "numeric", minute: "2-digit", hour12: true });
    const run = () => setT(f.format(new Date()));
    run();
    const id = setInterval(run, 15000);
    return () => clearInterval(id);
  }, []);
  return <p className="india" suppressHydrationWarning>{t ? `It is ${t} in India now.` : "India is at GMT+5:30."}</p>;
}
