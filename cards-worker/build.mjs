// Builds worker.js for the atlascards Cloudflare Worker from pages/*.html and assets/*.
// Assets are inlined as data: URIs so the worker stays a single self-contained script.
import {readFileSync, writeFileSync, mkdirSync} from "node:fs";
const here = new URL(".", import.meta.url);
const mime = {woff: "font/woff", webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml"};
const inline = html => html.replace(/\{\{asset:([\w.-]+)\}\}/g, (_, name) => {
  const ext = name.split(".").pop();
  return `data:${mime[ext]};base64,` + readFileSync(new URL("assets/" + name, here)).toString("base64");
});
const routes = {"/": "index.html", "/demo/": "demo.html", "/bip-boltalka/": "bip-boltalka.html"};
const pages = Object.fromEntries(Object.entries(routes).map(([path, file]) => [path, inline(readFileSync(new URL("pages/" + file, here), "utf8"))]));
const files = {"/demo/katya.vcf": readFileSync(new URL("pages/katya.vcf", here), "utf8")};
const worker = `const pages=${JSON.stringify(pages)};const files=${JSON.stringify(files)};export default{async fetch(request){let path=new URL(request.url).pathname;if(path==='/demo')path='/demo/';if(path==='/bip-boltalka')path='/bip-boltalka/';if(files[path])return new Response(files[path],{headers:{'content-type':'text/vcard; charset=utf-8','content-disposition':'attachment; filename="katya-atlas.vcf"','cache-control':'no-store'}});const html=pages[path];return html?new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}}):new Response('Not found',{status:404})}}`;
mkdirSync(new URL("dist/", here), {recursive: true});
writeFileSync(new URL("dist/worker.js", here), worker);
console.log("dist/worker.js", worker.length, "bytes");
