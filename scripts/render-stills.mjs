/**
 * Photographs the 3D models into public/pistons/*.webp, plus the home page line-up and the share picture.
 * Start the site first (npm run dev), then: npm run stills [-- name ...]   (lineup is a name too)
 */
import fs from "node:fs";
import puppeteer from "puppeteer-core";
import sharp from "sharp";
import { specs } from "./piston-specs.mjs";

const chrome = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const url = process.env.SITE_URL ?? "http://localhost:3000";
const only = process.argv.slice(2);
const regular = ["k76", "k80", "k85", "k87", "k95", "k102", "k144"]; // same order as src/data/pistons.ts
const browser = await puppeteer.launch({ executablePath: chrome, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const open = async () => {
  const page = await browser.newPage();
  page.on("console", (m) => m.type() === "error" && console.log("page:", m.text()));
  await page.goto(`${url}/studio`, { waitUntil: "networkidle0" });
  await page.waitForFunction("window.shoot");
  return page;
};
const bytes = (png) => Buffer.from(png.split(",")[1], "base64");

const shelf = { mirror: 0.26, shadow: 0.5 }, large = { mirror: 0.3, shadow: 0.5 };
const jobs = Object.keys(specs).flatMap((id) => [[id, "shelf", id, shelf], [id, "fit", `${id}-large`, large]]).filter(([id]) => !only.length || only.includes(id));
const page = await open();
for (const [id, framing, name, floor] of jobs) {
  const png = await page.evaluate((a, b, c, d) => window.shoot(a, b, c, {}, d), id, framing, 1400, floor);
  await sharp(bytes(png)).resize(framing === "shelf" ? 640 : 1000).webp({ quality: 86, alphaQuality: 90 }).toFile(`public/pistons/${name}.webp`);
}

if (!only.length || only.includes("lineup")) {
  const line = bytes(await page.evaluate((ids, i, w, h) => window.shootLineup(ids, i, w, h), regular, 5, 2400, 700));
  await sharp(line).webp({ quality: 84, alphaQuality: 88 }).toFile("public/pistons/lineup.webp");
  const logo = fs.readFileSync("src/components/Logo.tsx", "utf8").match(/<path[\s\S]*(?=<\/svg>)/)[0].replaceAll("fillRule", "fill-rule");
  const back = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><radialGradient id="g" cx=".5" cy=".55" r=".75"><stop offset="0" stop-color="#24545f"/><stop offset=".5" stop-color="#143a45"/><stop offset="1" stop-color="#0b2229"/></radialGradient></defs><rect width="1200" height="630" fill="url(#g)"/><svg x="400" y="62" width="400" height="51" viewBox="12 -2 804 104" fill="#fff">${logo}</svg></svg>`;
  const top = await sharp(line).resize({ height: 460 }).extract({ left: 189, top: 0, width: 1200, height: 460 }).toBuffer();
  await sharp(Buffer.from(back)).composite([{ input: top, left: 0, top: 160 }]).jpeg({ quality: 88 }).toFile("public/og.jpg");
}
await browser.close();
console.log("done", fs.readdirSync("public/pistons").length, "stills");
