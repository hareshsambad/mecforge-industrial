/**
 * Photographs the 3D models into public/pistons/*.webp.
 * Start the site first (npm run dev), then: npm run stills [-- name ...]
 */
import fs from "node:fs";
import puppeteer from "puppeteer-core";
import sharp from "sharp";
import { specs } from "./piston-specs.mjs";

const chrome = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const url = process.env.SITE_URL ?? "http://localhost:3000";
const only = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: chrome, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage();
page.on("console", (m) => m.type() === "error" && console.log("page:", m.text()));
await page.goto(`${url}/studio`, { waitUntil: "networkidle0" });
await page.waitForFunction("window.shoot");
const shots = Object.keys(specs).flatMap((id) => [[id, "shelf", id, {}], [id, "fit", `${id}-large`, {}]]);
shots.push(["k76", "fit", "k76-cut", { cut: 1, yaw: -0.9 }]);
for (const [id, framing, name, state] of shots) {
  if (only.length && !only.includes(id)) continue;
  const png = await page.evaluate((a, b, c, d) => window.shoot(a, b, c, d), id, framing, 1400, state);
  await sharp(Buffer.from(png.split(",")[1], "base64")).resize(framing === "shelf" ? 640 : 1000).webp({ quality: 86, alphaQuality: 90 }).toFile(`public/pistons/${name}.webp`);
}
await browser.close();
console.log("done", fs.readdirSync("public/pistons").length, "stills");
