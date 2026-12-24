export const STATUSES = [
  ["new", "New"],
  ["pending", "Pending"],
  ["fulfilled", "Fulfilled"],
  ["shipped", "Shipped"],
  ["complete", "Complete"],
] as const;
export type Status = (typeof STATUSES)[number][0];

export type Lead = {
  id: string; created_at: string; updated_at: string; status: Status; source: "website" | "whatsapp" | "panel";
  name: string; country: string; phone: string; email: string; piston: string; quantity: string;
  engine: string; sizes: string; message: string; notes: string;
};
export type LeadList = { leads: Lead[]; more: boolean; waiting: number; counts: Partial<Record<Status, number>> };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api${path}`, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  } catch {
    throw new ApiError(0, "No connection. Check the internet and try again.");
  }
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) {
    const m = data?.message;
    throw new ApiError(r.status, r.status < 500 && m ? (Array.isArray(m) ? m[0] : m) : "The panel cannot reach its database right now. Try again in a minute.");
  }
  return data as T;
}

/* Days are always counted in Indian time, wherever the panel is opened. */
const IST = 330 * 60_000;
export const dayKey = (d: string | number | Date) => new Date(new Date(d).getTime() + IST).toISOString().slice(0, 10);
export const today = () => dayKey(Date.now());
export const shift = (key: string, days: number) => new Date(Date.parse(`${key}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
export const startOf = (key: string) => `${key}T00:00:00.000+05:30`;
export function dayName(key: string) {
  const t = today();
  if (key === t) return "Today";
  if (key === shift(t, -1)) return "Yesterday";
  return new Date(`${key}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: key.slice(0, 4) === t.slice(0, 4) ? undefined : "numeric" });
}
export const timeOf = (d: string) => new Date(d).toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
