// Builds the static site for the atlascards Cloudflare Worker (Workers Static Assets) into dist/public/.
//   /            ← ../cards/          (ATLAS Cards service page)
//   /atlas/      ← ../ (repo root)    (ATLAS Smart Library landing)
//   /demo/, /bip-boltalka/            ← pages/*.html with assets/* inlined as data: URIs
//   /<client>/                        ← client cards, added later the same way
// The landing and the cards page stay editable in their usual places; GitHub Pages keeps serving them too.
import {readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync} from "node:fs";
import {buildCatalog, landingScript} from "./catalog.mjs";
const here = new URL(".", import.meta.url);
const repo = new URL("../", here);
const out = new URL("dist/public/", here);
const mime = {woff: "font/woff", webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml"};
const inline = html => html.replace(/\{\{asset:([\w.-]+)\}\}/g, (_, name) => {
  const ext = name.split(".").pop();
  return `data:${mime[ext]};base64,` + readFileSync(new URL("assets/" + name, here)).toString("base64");
});
const write = (path, text) => { const url = new URL(path, out); mkdirSync(new URL("./", url), {recursive: true}); writeFileSync(url, text); };
const copy = (from, to) => cpSync(new URL(from, repo), new URL(to, out), {recursive: true});

rmSync(new URL("dist/", here), {recursive: true, force: true});

// Card pages
write("demo/index.html", inline(readFileSync(new URL("pages/demo.html", here), "utf8")));
write("bip-boltalka/index.html", inline(readFileSync(new URL("pages/bip-boltalka.html", here), "utf8")));
write("demo/katya.vcf", readFileSync(new URL("pages/katya.vcf", here), "utf8"));

// ATLAS Cards service page at the root (its fonts are referenced as ../fonts/ → /fonts/)
write("index.html", readFileSync(new URL("cards/index.html", repo), "utf8"));
for (const f of ["card-ru.webp", "card-uk.webp", "card-pl.webp", "card-be.webp", "card-en.webp"]) copy("cards/" + f, f);
copy("fonts/", "fonts/");

// Portfolio album at /portfolio/
write("portfolio/index.html", readFileSync(new URL("portfolio/index.html", repo), "utf8"));
for (const f of ["sign-katya.webp", "sign-daniil.webp"]) copy("portfolio/" + f, "portfolio/" + f);

// ATLAS Smart Library landing at /atlas/
const landing = readFileSync(new URL("index.html", repo), "utf8");
if (!landing.includes("</body>")) throw new Error("The landing has no </body>");
write("atlas/index.html", landing.replace("</body>", () => landingScript() + "</body>"));
for (const l of ["ru", "uk", "be", "pl", "en"]) copy(`phone-catalog-${l}.webp`, `atlas/phone-catalog-${l}.webp`);
for (const f of ["poland-map.svg", "poland-map-LICENSE.txt"]) copy(f, "atlas/" + f);
copy("fonts/", "atlas/fonts/");
for (const l of ["ru", "uk", "be", "pl", "en"]) copy(`cards-worker/assets/catalog-og-${l}.jpg`, `atlas/catalog-og-${l}.jpg`);

// Public web catalog at /atlas/catalog/ from the export saved by the deploy workflow.
// ATLAS_CATALOG_JSON points to the file; without it the site is built without the catalog.
let catalogUrls = [];
const catalogFile = process.env.ATLAS_CATALOG_JSON;
if (catalogFile) {
  if (!existsSync(catalogFile)) throw new Error("Catalog export not found: " + catalogFile);
  catalogUrls = buildCatalog(JSON.parse(readFileSync(catalogFile, "utf8")), write);
  console.log(`catalog: ${catalogUrls.length} pages`);
}

write("robots.txt", "User-agent: *\nAllow: /\n\nSitemap: https://atlascards.org/sitemap.xml\n");
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://atlascards.org/</loc></url>
  <url><loc>https://atlascards.org/portfolio/</loc></url>
  <url><loc>https://atlascards.org/atlas/</loc></url>
${catalogUrls.map(url => `  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>
`.replace(/\n\n<\/urlset>/, "\n</urlset>"));
write("_headers", `/demo/katya.vcf
  Content-Type: text/vcard; charset=utf-8
  Content-Disposition: attachment; filename="katya-atlas.vcf"
  Cache-Control: no-store
`);
console.log("built dist/public");
