// Shared helpers: find the tracked pages and read their inline scripts.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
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
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes]) => !/\bsrc\s*=/i.test(attributes))
    .map((match) => ({
      code: match[2],
      start: match.index + match[0].indexOf(">") + 1,
    }));
}

/**
 * Inline event handlers such as onclick="next()".
 * @param {string} html
 */
export function inlineHandlers(html) {
  const markup = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "");
  return [
    ...markup.matchAll(/<([a-z][\w-]*)\b[^>]*?\son([a-z]+)\s*=\s*"([^"]*)"/gi),
  ].map(([, tag, event, code]) => ({ tag, event, code }));
}
