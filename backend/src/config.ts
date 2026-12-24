import { createHmac } from 'node:crypto';

function need(name: string, min: number) {
  const v = process.env[name] ?? '';
  if (v.length < min) throw new Error(`${name} is missing or shorter than ${min} characters. See backend/.env.example.`);
  return v;
}

export function readConfig() {
  const password = need('ADMIN_PASSWORD', 10);
  return {
    email: need('ADMIN_EMAIL', 3).trim().toLowerCase(),
    password,
    // Tied to the password, so changing the password ends every open session.
    signingKey: createHmac('sha256', need('SESSION_SECRET', 32)).update(password).digest('hex'),
    production: process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL),
  };
}
export type Config = ReturnType<typeof readConfig>;
export const CONFIG = Symbol('CONFIG');
