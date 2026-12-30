// Browser coverage of the inline scripts, merged over all tests and gated at 100%.
import { join } from "node:path";
import { CoverageReport } from "monocart-coverage-reports";
import { inlineScripts, OUT, readPage, repoFiles } from "./pages.mjs";

/** Every inline script in the repository, keyed by its source text. */
export const owned = new Map(
  repoFiles("*.html").flatMap((page) =>
    inlineScripts(readPage(page)).map((script, i) => [
      script.code,
      `${page}.script${i + 1}.js`,
    ]),
  ),
);

export const createReport = () =>
  new CoverageReport({
    name: "Inline script coverage",
    outputDir: join(OUT, "coverage"),
    reports: ["console-details", "json-summary"],
    logging: "error",
  });
