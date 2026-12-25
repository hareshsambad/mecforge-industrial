"use client";
import Link from "next/link";
import { useState } from "react";
import { site } from "@/data/site";

const sizes = [100, 250, 500, 1000, 2000, 3500, 5000, 7500, 10000, 15000, 20000, 30000, 50000];
const CELLS = 180;
const n = (x: number) => x.toLocaleString("en-US");

export function OrderSize() {
  const [i, setI] = useState(6);
  const q = sizes[i], month = site.capacity.low, share = q / month;
  const lit = Math.min(CELLS, Math.max(1, Math.round(share * CELLS)));
  const say =
    share < 0.06 ? "A good size for a first order. It fits in with our regular work."
    : share < 1 ? `About ${Math.round(share * 100)}% of what we can make in one month.`
    : share <= site.capacity.high / month + 0.01 ? "About one full month of production."
    : `About ${Math.ceil(share)} months of production, sent in lots so you are not left waiting.`;
  return (
    <div className="order">
      <div className="order-ask">
        <label htmlFor="qty">How many pistons do you need?</label>
        <output htmlFor="qty" className="order-n">{n(q)}</output>
        <input id="qty" type="range" min={0} max={sizes.length - 1} value={i} onChange={(e) => setI(+e.target.value)} aria-valuetext={`${n(q)} pistons`} style={{ "--p": `${(i / (sizes.length - 1)) * 100}%` } as React.CSSProperties} />
        <p className="order-say" aria-live="polite">{say}</p>
        <Link className="btn btn-main" href={`/quote?quantity=${q}`}>Get a quote for {n(q)}</Link>
      </div>
      <div className="order-tray" aria-hidden="true">
        <div className="tray">{Array.from({ length: CELLS }, (_, k) => <i key={k} className={k < lit ? "on" : ""} />)}</div>
        <p>One month in our workshop. Each circle is {month / CELLS} pistons.</p>
      </div>
    </div>
  );
}
