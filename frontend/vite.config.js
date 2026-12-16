import fs from "node:fs";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Search-engine setup, filled from BUILD variables (set them in Cloudflare):
//   SITE_URL                 https://your-site.example   (no trailing slash)
//   SITE_TITLE               shown when the site is shared
//   SITE_DESCRIPTION         one or two sentences about you
//   GOOGLE_SITE_VERIFICATION the code from Google Search Console's "HTML tag" method
// Without SITE_URL nothing is added, so local development is unaffected.
function seo(env) {
  const url = (env.SITE_URL || "").replace(/\/$/, "");
  const hasOgImage = fs.existsSync("public/og-image.png"); // optional 1200x630 sharing picture
  return {
    name: "seo",
    transformIndexHtml() {
      const meta = (attrs) => ({ tag: "meta", attrs, injectTo: "head" });
      const tags = [];
      if (env.SITE_DESCRIPTION) tags.push(meta({ name: "description", content: env.SITE_DESCRIPTION }));
      if (env.GOOGLE_SITE_VERIFICATION)
        tags.push(meta({ name: "google-site-verification", content: env.GOOGLE_SITE_VERIFICATION }));
      if (url) {
        tags.push({ tag: "link", attrs: { rel: "canonical", href: `${url}/` }, injectTo: "head" });
        tags.push(meta({ property: "og:type", content: "website" }));
        tags.push(meta({ property: "og:url", content: `${url}/` }));
        if (env.SITE_TITLE) tags.push(meta({ property: "og:title", content: env.SITE_TITLE }));
        if (env.SITE_DESCRIPTION) tags.push(meta({ property: "og:description", content: env.SITE_DESCRIPTION }));
        if (hasOgImage) {
          tags.push(meta({ property: "og:image", content: `${url}/og-image.png` }));
          tags.push(meta({ name: "twitter:card", content: "summary_large_image" }));
        }
      }
      return tags;
    },
    generateBundle() {
      if (!url) return;
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`,
      });
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source:
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          `  <url><loc>${url}/</loc></url>\n</urlset>\n`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return { plugins: [react(), seo(env)] };
});
