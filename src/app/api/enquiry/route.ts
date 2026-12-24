import { NextResponse } from "next/server";

const fields = ["piston", "quantity", "engine", "diameter", "height", "pinHeight", "pin", "name", "country", "reply", "message"] as const;

/** Sends an enquiry by email through Web3Forms. Only reports success if it was really delivered. */
export async function POST(req: Request) {
  const key = process.env.WEB3FORMS_ACCESS_KEY;
  if (!key) return NextResponse.json({ error: "Email is not set up" }, { status: 503 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const lead = Object.fromEntries(fields.map((f) => [f, String(body[f] ?? "").slice(0, 2000)]));
  if (!lead.name || !lead.country || !lead.reply || !lead.quantity) return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  try {
    const r = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: key, from_name: "Kriston website", subject: `Piston enquiry from ${lead.name}, ${lead.country}`, ...lead }),
    });
    if (!r.ok) throw new Error(`Web3Forms ${r.status}`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Enquiry email failed", e);
    return NextResponse.json({ error: "Could not send" }, { status: 502 });
  }
}
