import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "./fixtures.mjs";
import { readPage, repoFiles, SITE } from "./pages.mjs";

const pages = repoFiles("*.html");

for (const file of pages) {
  const path = "/" + file.replace(/index\.html$/, "");

  test(`${path} loads with a title and working local links`, async ({
    page,
    baseURL,
    request,
  }) => {
    if (file === "animal-classification/index.html")
      await page.route("https://en.wikipedia.org/**", (route) =>
        route.fulfill({ status: 404 }),
      );
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(await page.title()).not.toBe("");
    const urls = await page
      .locator("a[href], img[src], script[src], link[href]")
      .evaluateAll((elements) =>
        elements.map((element) =>
          "href" in element
            ? String(element.href)
            : /** @type {HTMLImageElement} */ (element).src,
        ),
      );
    const local = urls
      .map((url) => new URL(url))
      .filter((url) => url.origin === baseURL)
      // Vercel serves the analytics scripts at run time.
      .filter((url) => !url.pathname.startsWith("/_vercel/"));
    for (const { pathname } of local)
      expect((await request.get(pathname)).status(), pathname).toBe(200);
  });
}

test("the landing page opens every listed bit", async ({ page }) => {
  await page.goto("/");
  const links = page.locator("main li a");
  await expect(links.first()).toBeVisible();
  for (const href of await links.evaluateAll((all) =>
    all.map((link) => String(link.getAttribute("href"))),
  ))
    expect(existsSync(join(SITE, href, "index.html")), href).toBe(true);
  await page.getByRole("link", { name: /parallel coding agents/ }).click();
  await expect(page).toHaveURL(/\/parallel-agents\/$/);
  await expect(page.locator("h1")).toBeVisible();
});

test("routing adds the trailing slash and rejects unknown pages", async ({
  baseURL,
}) => {
  const redirect = await fetch(`${baseURL}/parallel-agents`, {
    redirect: "manual",
  });
  expect(redirect.status).toBe(308);
  expect(redirect.headers.get("location")).toBe("/parallel-agents/");
  expect((await fetch(`${baseURL}/missing/`)).status).toBe(404);
});

test("the package holds pages and leaves the check tooling out", () => {
  for (const file of pages)
    expect(existsSync(join(SITE, file)), file).toBe(true);
  for (const file of [
    ".github",
    "package.json",
    "CHECKS.md",
    "CLAUDE.md",
    "README.md",
  ])
    expect(existsSync(join(SITE, file)), file).toBe(false);
  expect(readPage("index.html")).toContain("<!doctype html>");
});
