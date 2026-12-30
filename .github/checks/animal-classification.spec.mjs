import { expect, test } from "./fixtures.mjs";

const PIXEL = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64",
);
const LION =
  "#/eukarya/animalia/vertebrata/chordata/mammalia/carnivora/felidae/panthera/p_leo";

/** Answers for the Wikipedia summary API, by article. Others return a full summary. */
/** @type {Record<string, { status?: number, json?: object, abort?: boolean }>} */
const ARTICLES = {
  Bacteria: { status: 404 },
  Archaea: { abort: true },
  Panthera_tigris: { json: { title: "Tiger" } },
  Plant: { json: { title: "Plant" } },
  Fungus: {
    json: {
      title: "Fungus",
      thumbnail: { source: "https://upload.wikimedia.org/broken.gif" },
    },
  },
};

test.beforeEach(async ({ page }) => {
  await page.route("https://en.wikipedia.org/**", (route) => {
    const title = decodeURIComponent(
      String(new URL(route.request().url()).pathname.split("/").pop()),
    );
    const answer = ARTICLES[title];
    if (answer?.abort) return route.abort();
    if (answer) return route.fulfill(answer);
    return route.fulfill({
      json: {
        title,
        thumbnail: { source: "https://upload.wikimedia.org/thumb.gif" },
        originalimage: { source: "https://upload.wikimedia.org/full.gif" },
        content_urls: {
          desktop: { page: `https://en.wikipedia.org/wiki/${title}` },
        },
      },
    });
  });
  await page.route("https://upload.wikimedia.org/**", (route) =>
    route.request().url().endsWith("broken.gif")
      ? route.fulfill({ status: 404 })
      : route.fulfill({ contentType: "image/gif", body: PIXEL }),
  );
});

/** @param {import("@playwright/test").Page} page @param {string} id */
const node = (page, id) => page.locator(`.node[data-node-id="${id}"]`);

test("opens on the lion with its images and Wikipedia link", async ({
  page,
}) => {
  await page.goto("/animal-classification/");
  await expect(page).toHaveURL("/animal-classification/" + LION);
  await expect(page.locator(".crumb")).toHaveCount(9);
  const card = page.locator(".species-final");
  await expect(card.locator(".latin-full")).toHaveText("Panthera leo");
  await expect(card.locator("img.hero")).toHaveAttribute("src", /full\.gif$/);
  await expect(card.locator(".wiki-link")).toHaveAttribute(
    "href",
    /en\.wikipedia\.org\/wiki\//,
  );
  await expect(node(page, "eukarya").locator("img")).toHaveClass(/loaded/);
  await expect(node(page, "eukarya")).toHaveClass(/main/);
});

test("marks images that are missing or broken", async ({ page }) => {
  await page.goto("/animal-classification/");
  for (const id of ["bacteria", "archaea", "plantae", "fungi"])
    await expect(node(page, id).locator("img")).toHaveClass(/missing/);
});

test("clicking a node changes the path and Back restores it", async ({
  page,
}) => {
  await page.goto("/animal-classification/");
  await node(page, "eukarya").click();
  await expect(page).toHaveURL("/animal-classification/#/eukarya");
  await expect(page.locator(".species-final")).toHaveCount(0);
  await expect(page.locator(".level")).toHaveCount(2);

  await node(page, "plantae").click();
  await expect(page).toHaveURL("/animal-classification/#/eukarya/plantae");
  await expect(node(page, "plantae")).toHaveClass(/main/);
  await node(page, "plantae").click();
  await expect(page).toHaveURL("/animal-classification/#/eukarya/plantae");

  await node(page, "animalia").click();
  await expect(node(page, "animalia")).toHaveClass(/main/);
  await expect(node(page, "plantae")).not.toHaveClass(/main/);

  await page.goBack();
  await expect(page).toHaveURL("/animal-classification/#/eukarya/plantae");
  await page.goBack();
  await page.goBack();
  await expect(page.locator(".species-final .latin-full")).toHaveText(
    "Panthera leo",
  );
});

test("a breadcrumb cuts the path at that rank", async ({ page }) => {
  await page.goto("/animal-classification/");
  await page.locator(".crumb").nth(4).click();
  await expect(page).toHaveURL(
    "/animal-classification/#/eukarya/animalia/vertebrata/chordata/mammalia",
  );
  await page.locator(".crumb").nth(4).click();
  await expect(page.locator(".crumb")).toHaveCount(5);
});

test("a domain without details shows its own card", async ({ page }) => {
  await page.goto("/animal-classification/#/bacteria");
  const card = page.locator(".species-final");
  await expect(card.locator(".latin-full")).toHaveText("Bacteria");
  await expect(card.locator("p")).toHaveText("");
  await expect(card.locator("img.hero")).not.toHaveAttribute("src");
  await expect(card.locator(".wiki-link")).toHaveCount(0);
});

test("a link with an unknown name keeps the known part", async ({ page }) => {
  await page.goto("/animal-classification/#/eukarya/unicorn");
  await expect(page.locator(".crumb")).toHaveCount(1);
});

test("a link with only unknown names opens the lion", async ({ page }) => {
  await page.goto("/animal-classification/#/unicorn");
  await expect(page.locator(".crumb")).toHaveCount(9);
});

test("an unrelated rank stops at the last valid parent", async ({ page }) => {
  await page.goto("/animal-classification/#/bacteria/plantae");
  await expect(page.locator(".crumb")).toHaveCount(1);
  await expect(page.locator(".species-final .latin-full")).toHaveText(
    "Bacteria",
  );
});

test("a valid name from a different parent stops the path", async ({
  page,
}) => {
  await page.goto("/animal-classification/#/eukarya/bacteria");
  await expect(page.locator(".crumb")).toHaveCount(1);
  await expect(node(page, "eukarya")).toHaveClass(/main/);
});

test("the main node moves when only the last rank changes", async ({
  page,
}) => {
  await page.goto("/animal-classification/#/eukarya");
  await page.evaluate(() => {
    location.hash = "#/archaea";
  });
  await expect(node(page, "archaea")).toHaveClass(/main/);
  await expect(page.locator(".species-final .latin-full")).toHaveText(
    "Archaea",
  );
  // The same path with an extra slash changes the address, not the tree.
  await page.evaluate(() => {
    location.hash = "#//archaea";
  });
  await expect(page.locator(".crumb")).toHaveCount(1);
  await page.evaluate(() => {
    location.hash = "#/unicorn";
  });
  await expect(page.locator(".crumb")).toHaveCount(9);
});

/**
 * Run code against the page's own top-level functions.
 * @param {import("@playwright/test").Page} page
 * @param {string} code
 * @returns {Promise<unknown>}
 */
const call = (page, code) => page.evaluate(code);

test("a species without a picture or link still has a card", async ({
  page,
}) => {
  await page.goto("/animal-classification/#/p_tigris");
  const card = page.locator(".species-final");
  await expect(card.locator("h2")).not.toBeEmpty();
  await expect(card.locator("img.hero")).not.toHaveAttribute("src");
  await expect(card.locator(".wiki-link")).toHaveCount(0);
});

test("taxonomy entries get defaults for what they leave out", async ({
  page,
}) => {
  await page.goto("/animal-classification/");
  expect(await call(page, 'S("x", "نام", "Nomen")')).toMatchObject({
    wiki: "Nomen",
    info: "",
  });
  const bare =
    '{ id: "x", rank: "Strain", rankFa: "", fa: "", latin: "Nomen", wiki: "" }';
  expect(
    await call(
      page,
      `(() => { const n = buildLevel("Strain", "", [${bare}], null, 0).querySelector(".node");
        return [n.dataset.color, n.querySelector("img").className]; })()`,
    ),
  ).toEqual(["indigo", "node-img missing"]);
  expect(
    await call(page, `buildSpeciesCard(${bare}).querySelector("img").src`),
  ).toBe("");
});

test("rendering the same path twice keeps the page", async ({ page }) => {
  await page.goto("/animal-classification/");
  expect(
    await call(
      page,
      `(() => { const tree = document.getElementById("tree"); const before = [...tree.children];
        const entries = history.length; render(); writeHash(false);
        return before.length === tree.children.length && before.every((e, i) => e === tree.children[i]) && entries === history.length; })()`,
    ),
  ).toBe(true);
});

test("an image that is already loaded shows at once", async ({ page }) => {
  await page.goto("/animal-classification/");
  const thumb = `data:image/gif;base64,${PIXEL.toString("base64")}`;
  expect(
    await call(
      page,
      `(async () => { const img = new Image(); img.src = "${thumb}"; await img.decode();
        applyImage(img, { thumb: "${thumb}" }); return img.className; })()`,
    ),
  ).toBe("loaded");
});

test("the tree can be cleared before it scrolls into view", async ({
  page,
}) => {
  await page.goto("/animal-classification/");
  await call(
    page,
    'currentPath = ["archaea"]; render(); document.getElementById("tree").replaceChildren()',
  );
  await page.waitForTimeout(100);
  await expect(page.locator(".level")).toHaveCount(0);
});

test("unknown entries in the path are skipped", async ({ page }) => {
  await page.goto("/animal-classification/");
  await call(page, 'currentPath = ["unicorn"]; render();');
  await expect(page.locator(".crumb")).toHaveCount(0);
  await expect(page.locator(".level")).toHaveCount(0);
  await call(
    page,
    'updateMain(buildLevel("", "", [], null, 0), "unicorn"); void 0',
  );
});

test("address changes can be suppressed", async ({ page }) => {
  await page.goto("/animal-classification/#/eukarya");
  await call(
    page,
    'suppressHashChange = true; location.hash = "#/archaea"; void 0',
  );
  await expect(page).toHaveURL("/animal-classification/#/archaea");
  await expect(node(page, "eukarya")).toHaveClass(/main/);
});
