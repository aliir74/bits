// Serve a built site with the routing rules in vercel.json that this repository uses.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

/** @type {Record<string, string>} */
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

/** @typedef {{ source: string, destination: string }} Rule */

// ":slug" matches one path segment and ":path+" matches one or more.
/** @param {string} source */
const pattern = (source) =>
  new RegExp(
    "^" +
      source
        .replace(/:(\w+)\+/g, "(?<$1>.+)")
        .replace(/:(\w+)/g, "(?<$1>[^/]+)") +
      "$",
  );

/**
 * @param {Rule[]} rules
 * @param {string} path
 */
function route(rules, path) {
  for (const { source, destination } of rules) {
    const match = pattern(source).exec(path);
    if (match)
      return destination.replace(
        /:(\w+)/g,
        (/** @type {string} */ whole) =>
          match.groups?.[whole.slice(1)] ?? whole,
      );
  }
  return null;
}

/**
 * @param {string} site
 * @param {string} configPath
 */
export function startServer(site, configPath) {
  /** @type {{ redirects?: Rule[], rewrites?: Rule[] }} */
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  /** @param {string} path */
  const find = (path) => {
    const file = join(site, normalize(path));
    if (path.endsWith("/")) {
      const index = join(file, "index.html");
      return existsSync(index) ? index : null;
    }
    return existsSync(file) && statSync(file).isFile() ? file : null;
  };
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    const path = decodeURIComponent(url.pathname);
    if (!extname(path) && !path.endsWith("/")) {
      response.writeHead(308, { location: `${url.pathname}/${url.search}` });
      return response.end();
    }
    const redirect = route(config.redirects ?? [], path);
    if (redirect) {
      response.writeHead(307, { location: redirect });
      return response.end();
    }
    const file = find(path) ?? find(route(config.rewrites ?? [], path) ?? path);
    if (!file) {
      response.writeHead(404);
      return response.end("not found");
    }
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "" });
    return response.end(readFileSync(file));
  });
  return server;
}
