// Shared helpers: find the tracked pages and read their inline scripts.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parse } from "parse5";
import { join } from "node:path";

export const ROOT = join(import.meta.dirname, "../..");
export const OUT = join(ROOT, ".checks");
export const SITE = join(OUT, "site");

/**
 * Tracked files plus new files that git does not ignore.
 * @param {...string} patterns
 */
export function repoFiles(...patterns) {
  const args = ["ls-files", "-z", "-co", "--exclude-standard", "--"];
  return execFileSync("git", [...args, ...patterns], {
    cwd: ROOT,
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean);
}

/** @param {string} page */
export function readPage(page) {
  return readFileSync(join(ROOT, page), "utf8");
}

/**
 * Inline classic scripts with their offset in the page.
 * @param {string} html
 */
export function inlineScripts(html) {
  /** @type {{code:string,start:number}[]} */
  const scripts = [];
  /** @param {import("parse5").DefaultTreeAdapterMap["node"]} node */
  function visit(node) {
    if ("attrs" in node) {
      if (node.attrs.some(({ name }) => /^on[a-z]/i.test(name)))
        throw new Error("Move event handlers into a measured script");
      if (node.tagName === "script") {
        const src = node.attrs.find((a) => a.name === "src");
        if (src) {
          if (!/^\/_vercel\/(speed-)?insights\/script\.js$/.test(src.value))
            throw new Error("External script outside coverage: " + src.value);
        } else {
          const start = node.sourceCodeLocation?.startTag?.endOffset;
          const end = node.sourceCodeLocation?.endTag?.startOffset;
          if (start === undefined || end === undefined)
            throw new Error("Malformed script");
          scripts.push({ start, code: html.slice(start, end) });
        }
      }
    }
    if ("childNodes" in node) node.childNodes.forEach(visit);
  }
  visit(parse(html, { sourceCodeLocationInfo: true }));
  return scripts.sort((a, b) => a.start - b.start);
}
