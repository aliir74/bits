// Assemble the files Vercel publishes into .checks/site. The browser tests run against this copy.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { repoFiles, ROOT, SITE } from "./pages.mjs";

const ignored = readFileSync(join(ROOT, ".vercelignore"), "utf8")
  .split("\n")
  .filter((line) => line.startsWith("/"))
  .map((line) => line.slice(1));
const files = repoFiles().filter(
  (file) =>
    existsSync(join(ROOT, file)) &&
    !ignored.some((path) => file === path || file.startsWith(path + "/")),
);
if (!files.includes("index.html")) throw new Error("index.html is missing");

rmSync(SITE, { recursive: true, force: true });
for (const file of files) {
  mkdirSync(dirname(join(SITE, file)), { recursive: true });
  cpSync(join(ROOT, file), join(SITE, file));
}
console.log(`packaged ${files.length} files`);
