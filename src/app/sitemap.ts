import type { MetadataRoute } from "next";
import { pistons } from "@/data/pistons";
import { site } from "@/data/site";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/pistons", "/about", "/quote", ...pistons.map((p) => `/pistons/${p.slug}`)].map((u) => ({ url: site.url + u }));
}
