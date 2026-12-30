import { join } from "node:path";
import { createReport, owned } from "./coverage.mjs";
import { ROOT, SITE } from "./pages.mjs";
import { startServer } from "./server.mjs";

const METRICS = /** @type {const} */ ([
  "statements",
  "branches",
  "functions",
  "lines",
]);

export default async function setup() {
  createReport().cleanCache();
  const server = startServer(SITE, join(ROOT, "vercel.json"));
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(null));
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("no port");
  process.env.SITE_URL = `http://127.0.0.1:${address.port}`;

  return async () => {
    server.closeAllConnections();
    server.close();
    const results = await createReport().generate();
    const measured = new Set(results?.files.map((file) => file.sourcePath));
    const missing = [...owned.values()].filter((name) => !measured.has(name));
    if (missing.length)
      throw new Error(`no coverage data for ${missing.join(", ")}`);
    for (const metric of METRICS) {
      const { pct } =
        /** @type {import("monocart-coverage-reports").CoverageResults} */ (
          results
        ).summary[metric];
      if (pct !== 100)
        throw new Error(`${metric} coverage is ${pct}%, not 100%`);
    }
  };
}
