// Write each page's inline JavaScript to .checks/inline so the lint and type tools can read it.
// Markup becomes blank space, so reported line and column numbers match the page.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inlineScripts, OUT, readPage, repoFiles } from "./pages.mjs";

const BYPASS =
  /@ts-(ignore|nocheck|expect-error)|(eslint|oxlint)-disable|(v8|c8|istanbul|node:coverage)\s+(ignore|disable)|type-coverage:\s*ignore/i;
for (const file of repoFiles(
  "*.js",
  "*.mjs",
  "*.cjs",
  "*.ts",
  "*.tsx",
  "*.jsx",
  "*.mts",
  "*.cts",
)) {
  if (!/^\.github\/checks\/[^/]+\.mjs$/.test(file))
    throw new Error(file + " is outside the checked projects");
  if (BYPASS.test(readPage(file)))
    throw new Error(file + " switches a check off");
}
/** @type {Set<string>} */
const sources = new Set();
const dir = join(OUT, "inline");
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

let written = 0;
for (const page of repoFiles("*.html")) {
  const html = readPage(page);
  const scripts = inlineScripts(html);
  if (!scripts.length) continue;
  if (BYPASS.test(html)) throw new Error(`${page} switches a check off`);
  let code = "";
  let at = 0;
  for (const script of scripts) {
    if (sources.has(script.code))
      throw new Error(page + " duplicates a measured script");
    sources.add(script.code);
    code += html.slice(at, script.start).replace(/[^\n]/g, " ") + script.code;
    at = script.start + script.code.length;
  }
  writeFileSync(join(dir, page.replaceAll("/", "__") + ".js"), code + "\n");
  written++;
}
if (!written) throw new Error("no inline scripts found");
console.log(`extracted inline scripts from ${written} pages`);
