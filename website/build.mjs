// Builds dist/ from src/: one page per language in src/locales, a shared 404 page, and assets.
// Usage: node build.mjs   (no dependencies)
//
// Template syntax in src/page.html:
//   {{a.b}}            text from the locale, HTML-escaped
//   {{{a.b}}}          same, unescaped (for strings that contain markup)
//   {{#each a.b}}…{{/each}}  repeat for each item; inside, {{.}} is the item
//                            and names are looked up on the item first
//   {{root}}           relative path from the page to the site root
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const SRC = "src";
const OUT = "dist";
const DEFAULT_LANG = "sv";

const template = readFileSync(join(SRC, "page.html"), "utf8");
const site = JSON.parse(readFileSync(join(SRC, "site.json"), "utf8")); // settings shared by all languages
site.year = Math.max(new Date().getFullYear(), site.copyrightMinYear); // © year in the footer
const locales = readdirSync(join(SRC, "locales"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(join(SRC, "locales", f), "utf8")))
  .sort((a, b) => (a.lang === DEFAULT_LANG ? -1 : b.lang === DEFAULT_LANG ? 1 : a.lang.localeCompare(b.lang)));

// Every locale must have the same keys (and list lengths) as the default one.
function shape(value, path = "") {
  if (Array.isArray(value)) return [`${path}[${value.length}]`, ...value.flatMap((v, i) => shape(v, `${path}[${i}]`))];
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k));
  return [path];
}
const reference = new Set(shape(locales[0]));
for (const locale of locales.slice(1)) {
  const keys = new Set(shape(locale));
  const missing = [...reference].filter((k) => !keys.has(k));
  const extra = [...keys].filter((k) => !reference.has(k));
  if (missing.length || extra.length) {
    throw new Error(`${locale.lang}.json does not match ${locales[0].lang}.json\n  missing: ${missing.join(", ") || "-"}\n  extra: ${extra.join(", ") || "-"}`);
  }
}

// Each Labs project gets its stage (track and stamp) from site.json: need, poc, beta or ga.
for (const { lang, tools } of locales) {
  for (const item of tools.items) {
    item.stageId = site.toolStages[item.id];
    item.stage = tools.stages[item.stageId];
    if (!item.stage) throw new Error(`${lang}.json: no valid stage for "${item.id}" in site.json`);
    if (item.stamp) item.stage = { ...item.stage, stamp: item.stamp }; // a project can have its own stamp text
  }
}

const escape = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function lookup(stack, path) {
  if (path === ".") return stack[0];
  const [head, ...rest] = path.split(".");
  const scope = stack.find((ctx) => ctx && typeof ctx === "object" && head in ctx);
  const value = rest.reduce((v, k) => v?.[k], scope?.[head]);
  if (value === undefined) throw new Error(`Missing text for {{${path}}}`);
  return value;
}

function render(tpl, stack) {
  return tpl
    .replace(/^[ \t]*\{\{#each ([\w.]+)\}\}\n([\s\S]*?)^[ \t]*\{\{\/each\}\}\n/gm, (_, path, body) =>
      lookup(stack, path).map((item) => render(body, [item, ...stack])).join(""))
    .replace(/\{\{\{([\w.]+)\}\}\}/g, (_, path) => lookup(stack, path))
    .replace(/\{\{([\w.]+)\}\}/g, (_, path) => escape(lookup(stack, path)));
}

// Adds ?v=<content hash> to every local asset link, so browsers never mix old and new files.
const versions = new Map();
const version = (file) => {
  if (!versions.has(file)) versions.set(file, createHash("sha256").update(readFileSync(join(SRC, file))).digest("hex").slice(0, 8));
  return versions.get(file);
};
const withVersions = (html) =>
  html.replace(/(src|href)="((?:\.\.?\/|\/)*)(images\/[^"?#]+|style\.css|site\.js)"/g,
    (_, attr, prefix, file) => `${attr}="${prefix}${file}?v=${version(file)}"`);

rmSync(OUT, { recursive: true, force: true });
for (const dir of ["images", "fonts"]) cpSync(join(SRC, dir), join(OUT, dir), { recursive: true, filter: (p) => !p.endsWith(".DS_Store") });
for (const file of ["style.css", "site.js"]) cpSync(join(SRC, file), join(OUT, file));

for (const locale of locales) {
  const root = locale.dir ? "../".repeat(locale.dir.split("/").filter(Boolean).length) : "./";
  const languages = locales.map(({ lang, dir, label, short, flag }) => ({
    lang, dir, label, short, flag,
    current: lang === locale.lang ? ' aria-current="page"' : "",
  }));
  const html = withVersions(render(template, [{ ...locale, root, languages, site }]));
  mkdirSync(join(OUT, locale.dir), { recursive: true });
  writeFileSync(join(OUT, locale.dir, "index.html"), html);
  console.log(`built ${join(OUT, locale.dir, "index.html")}`);
}

// CloudFront serves /404.html for any missing path, so it uses absolute paths and shows every language.
writeFileSync(join(OUT, "404.html"), withVersions(render(readFileSync(join(SRC, "404.html"), "utf8"), [{ root: "/", locales }])));
console.log(`built ${join(OUT, "404.html")}`);
