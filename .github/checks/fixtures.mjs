import { test as base, expect } from "@playwright/test";
import { createReport, owned } from "./coverage.mjs";

export { expect };

const STUBS = /^\/_vercel\/(speed-)?insights\/script\.js$/;
const FONTS = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

/**
 * A page that stays offline, fails on page errors and records coverage.
 * Tests add their own routes for the external services they need.
 */
export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    /** @type {string[]} */
    const problems = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (FONTS.includes(url.hostname))
        return route.fulfill({ contentType: "text/css", body: "" });
      if (url.origin === baseURL) {
        if (STUBS.test(url.pathname))
          return route.fulfill({ contentType: "text/javascript", body: "" });
        return route.continue();
      }
      problems.push(`unexpected request to ${url.href}`);
      return route.abort();
    });
    const collect = async () => {
      const entries = await page.coverage.stopJSCoverage();
      const mine = entries.flatMap((entry) => {
        const name = owned.get(entry.source ?? "");
        return name ? [{ ...entry, url: name }] : [];
      });
      if (mine.length) await createReport().add(mine);
    };
    const start = () =>
      page.coverage.startJSCoverage({ resetOnNavigation: false });
    // The engine can drop the counts of a page that is gone, so save them first.
    const goto = page.goto.bind(page);
    const reload = page.reload.bind(page);
    page.goto = async (...args) => {
      await collect();
      await start();
      return goto(...args);
    };
    page.reload = async (...args) => {
      await collect();
      await start();
      return reload(...args);
    };
    await start();
    await use(page);
    await collect();
    expect(problems).toEqual([]);
  },
});
