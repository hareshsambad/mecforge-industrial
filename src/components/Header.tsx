"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site, whatsappLink } from "@/data/site";
import { Phone, WhatsApp } from "./Icons";
import { Logo } from "./Logo";

const links = [
  ["/pistons", "Pistons"],
  ["/#making", "How we make them"],
  ["/about", "About us"],
] as const;

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);
  return (
    <header className="head">
      <div className="wrap head-in">
        <Link href="/" className="head-logo" aria-label="Kriston home"><Logo /></Link>
        <nav id="nav" className={open ? "nav is-open" : "nav"} aria-label="Main">
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>
          ))}
        </nav>
        <a className="btn btn-ghost head-wa" href={whatsappLink()} target="_blank" rel="noopener"><WhatsApp />WhatsApp</a>
        <Link className="btn btn-main head-quote" href="/quote">Get a quote</Link>
        <button className="burger" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      </div>
    </header>
  );
}

/** Always in reach of the thumb on phones. */
export function ContactBar() {
  const path = usePathname();
  if (path === "/quote") return null;
  return (
    <div className="bar">
      <a href={whatsappLink()} target="_blank" rel="noopener"><WhatsApp />WhatsApp</a>
      <a href={`tel:${site.contact.phone}`}><Phone />Call</a>
      <Link href="/quote" className="bar-quote">Get a quote</Link>
    </div>
  );
}
