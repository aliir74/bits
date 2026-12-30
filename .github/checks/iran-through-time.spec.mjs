import { expect, test } from "./fixtures.mjs";

/** @typedef {import("@playwright/test").Page} Page */

const PATH = "/iran-through-time/";
const LAST = 32;

/** @param {Page} page */
const strip = (page) => page.getByRole("slider");
/** @param {Page} page @param {number} index */
const expectSnapshot = (page, index) =>
  expect(strip(page)).toHaveAttribute("aria-valuenow", String(index));
/** @param {Page} page */
const battles = (page) => page.locator("#wars li button");

/** @param {Page} page @param {string} [query] */
async function open(page, query = "") {
  await page.clock.install();
  await page.goto(PATH + query);
  await expectSnapshot(page, 0);
  await page.clock.runFor(1000);
}

/** Jump to a snapshot by its tick and let the scroll lock expire. */
/** @param {Page} page @param {number} index */
async function jump(page, index) {
  await page.locator(".tick").nth(index).dispatchEvent("click");
  await expectSnapshot(page, index);
  // Smooth scrolling runs in real time, so it must finish before the clock moves.
  await expect
    .poll(() => strip(page).evaluate((element) => element.scrollLeft))
    .toBe(index * 64);
  await page.clock.runFor(1500);
}

/** Press the mouse on the middle of the timeline. @param {Page} page */
async function grab(page) {
  await strip(page).scrollIntoViewIfNeeded();
  const box = await strip(page).boundingBox();
  if (!box) throw new Error("the timeline is not visible");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  return [x, y];
}

test("shows the first map in English", async ({ page }) => {
  await open(page);
  await expect(page).toHaveTitle("Iran Through Time");
  await expect(page.locator("#yr")).toHaveText("1000 BC");
  await expect(page.locator("#fix a")).toHaveAttribute("href", /^https:/);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await jump(page, 7);
  await expect(page.locator("#yr")).toHaveText("AD 1");
  await expect(page.locator("#fix")).toBeEmpty();
});

test("switches to Persian and remembers it", async ({ page }) => {
  await open(page);
  await page.locator("#lang").click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page).toHaveTitle("ایران در گذر تاریخ");
  await expect(page).toHaveURL(/lang=fa/);
  await expect(page.locator("#yr")).toHaveText("1000 پ.م");
  await jump(page, 7);
  await expect(page.locator("#yr")).toHaveText("1 م");
  await jump(page, 18);
  // One battle has no Persian article, so its source stays in English.
  await expect(page.locator('#wars a[href^="https://en."]')).toHaveCount(1);
  await jump(page, LAST);
  await expect(page.locator("#wars h2")).toHaveCount(2);

  await page.goto(PATH);
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await page.goto(PATH + "?lang=en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test.describe("with a Persian browser", () => {
  test.use({ locale: "fa-IR" });
  test("starts in Persian", async ({ page }) => {
    await open(page);
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await page.locator("#lang").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test("works when the browser gives no language, storage or history", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "language", { value: "" });
  });
  await open(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
    history.replaceState = () => {
      throw new DOMException("blocked", "SecurityError");
    };
  });
  await page.reload();
  await expectSnapshot(page, 0);
  await page.locator("#wt").click();
  await expect(page.locator("#wt")).toHaveAttribute("aria-pressed", "false");
  await page.locator("#spd").click();
  await expect(page.locator("#spd")).toHaveText("2×");
  await page.locator("#lang").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
});

test("keys move the timeline and stop at both ends", async ({ page }) => {
  await open(page);
  await page.keyboard.press("ArrowRight");
  await expectSnapshot(page, 1);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expectSnapshot(page, 0);
  await strip(page).focus();
  await page.keyboard.press("End");
  await expectSnapshot(page, LAST);
  await page.keyboard.press("ArrowRight");
  await expectSnapshot(page, LAST);
  await page.keyboard.press("Home");
  await expectSnapshot(page, 0);
});

test("labels of a map that is skipped never appear", async ({ page }) => {
  await open(page);
  await page.evaluate("show(20); show(0);");
  await page.clock.runFor(1000);
  const names = (await page.locator("#L text").allTextContents()).sort();
  await page.reload();
  await expectSnapshot(page, 0);
  expect((await page.locator("#L text").allTextContents()).sort()).toEqual(
    names,
  );
});

test("keys inside the battle list do not move the timeline", async ({
  page,
}) => {
  await open(page);
  await jump(page, 3);
  await battles(page).first().focus();
  await page.keyboard.press("ArrowRight");
  await expectSnapshot(page, 3);
});

test("dragging, scrolling and swiping move the timeline", async ({ page }) => {
  await open(page);
  const [x, y] = await grab(page);
  await expect(strip(page)).toHaveClass(/drag/);
  // Release above the timeline: a release on it also clicks the tick that was grabbed.
  await page.mouse.move(x - 128, y - 100);
  await page.mouse.up();
  await expect(strip(page)).not.toHaveClass(/drag/);
  await expectSnapshot(page, 2);
  await page.clock.runFor(1500);

  await strip(page).evaluate((element) => {
    element.scrollLeft = 64 * 5;
  });
  await expectSnapshot(page, 5);

  // Space plays only while no control has the focus.
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await strip(page).blur();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await strip(page).hover();
  await page.mouse.wheel(0, 1);
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await strip(page).dispatchEvent("pointerdown", { pointerType: "touch" });
  await strip(page).dispatchEvent("touchstart");
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
});

test("the outline morphs while the timeline is between two maps", async ({
  page,
}) => {
  await open(page);
  const outline = page.locator("#MO");
  for (const index of [0, 10, 23]) {
    await jump(page, index);
    const first = String(await outline.getAttribute("d"));
    const [x, y] = await grab(page);
    await page.mouse.move(x - 32, y);
    await expect(outline).not.toHaveAttribute("d", first);
    const half = String(await outline.getAttribute("d"));
    await page.mouse.move(x - 64, y);
    await expect(outline).not.toHaveAttribute("d", half);
    await expect(outline).not.toHaveAttribute("d", first);
    await page.mouse.move(x, y);
    await expect(outline).toHaveAttribute("d", first);
    await page.mouse.up();
    await page.clock.runFor(1500);
  }
});

test("play runs to the last map, then starts again", async ({ page }) => {
  await open(page);
  await jump(page, 29);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expectSnapshot(page, 30);
  await page.clock.runFor(30_000);
  await expectSnapshot(page, LAST);
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expectSnapshot(page, 1);
});

test("the whole timeline plays without wars", async ({ page }) => {
  await open(page);
  await page.locator("#wt").click();
  await page.locator("#spd").click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.clock.runFor(60_000);
  await expectSnapshot(page, LAST);
});

test("pause keeps the position and resume continues", async ({ page }) => {
  await open(page);
  await jump(page, 3);
  await page.locator("#play").click();
  await page.clock.runFor(500);
  await page.locator("#play").click();
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  const before = await strip(page).evaluate((element) => element.scrollLeft);
  await page.locator("#play").click();
  await page.clock.runFor(200);
  await expectSnapshot(page, 4);
  const after = await strip(page).evaluate((element) => element.scrollLeft);
  expect(after).toBeGreaterThan(before);
  await page.locator("#play").click();
  await page.keyboard.press("ArrowLeft");
  await expectSnapshot(page, 3);
});

test("speed applies to running battles and is remembered", async ({ page }) => {
  await open(page);
  await jump(page, 3);
  await page.locator("#spd").click();
  await expect(page.locator("#spd")).toHaveAttribute("aria-pressed", "true");
  const rates = () =>
    page.evaluate(() => [
      ...new Set(document.getAnimations().map((a) => a.playbackRate)),
    ]);
  await battles(page).first().click();
  expect(await rates()).toContain(2);
  await page.reload();
  await expect(page.locator("#spd")).toHaveText("2×");
  await page.locator("#spd").click();
  await expect(page.locator("#spd")).toHaveText("1×");
});

test("battles are listed, highlighted and can be hidden", async ({ page }) => {
  await open(page);
  await expect(battles(page)).toHaveCount(0);
  await jump(page, 3);
  const count = await battles(page).count();
  expect(count).toBeGreaterThan(2);
  await expect(page.locator("#WM .wg")).toHaveCount(count);

  await battles(page).nth(1).hover();
  await expect(page.locator("#WM .wg.on")).toHaveAttribute("data-j", "1");
  await page.mouse.move(0, 0);
  await expect(page.locator("#WM .wg.on")).toHaveCount(0);

  await battles(page).nth(1).click();
  await expect(battles(page).nth(1)).toHaveClass(/on/);
  await page.mouse.move(0, 0);
  await expect(page.locator("#WM .wg.on")).toHaveAttribute("data-j", "1");
  await page.locator("#WM .ws").first().dispatchEvent("click");
  await expect(battles(page).first()).toHaveClass(/on/);

  await page.locator("#wt").click();
  await expect(battles(page)).toHaveCount(0);
  await expect(page.locator("#WM .wg")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("#wt")).toHaveAttribute("aria-pressed", "false");
  await page.locator("#wt").click();
  await expect(page.locator("#wt")).toHaveAttribute("aria-pressed", "true");
});

test("a new window size redraws the battles", async ({ page }) => {
  await open(page);
  await jump(page, 3);
  await battles(page).first().click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.runFor(500);
  await expect(battles(page).first()).not.toHaveClass(/on/);
  await expect(page.locator("#WM .wg").first()).toBeVisible();
});

test("the timeline works while the map is hidden", async ({ page }) => {
  await page.addInitScript(() => {
    // Some engines throw when a hidden label is measured.
    const measure = SVGGraphicsElement.prototype.getBBox;
    SVGGraphicsElement.prototype.getBBox = function () {
      if (this.classList.contains("lab")) throw new Error("not rendered");
      return measure.call(this);
    };
  });
  await open(page);
  await page.addStyleTag({ content: ".map svg { display: none }" });
  await page.setViewportSize({ width: 800, height: 800 });
  await page.clock.runFor(500);
  await jump(page, 3);
  await expect(battles(page).first()).toBeVisible();
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("maps change without animation", async ({ page }) => {
    await open(page);
    await jump(page, 3);
    expect(
      await page.evaluate(
        () =>
          document.getAnimations().filter((a) => !(a instanceof CSSTransition))
            .length,
      ),
    ).toBe(0);
    await page.locator("#play").click();
    await page.clock.runFor(3000);
    await expectSnapshot(page, 5);
    await page.locator("#play").click();
    // The Mongol capital lies off the map, so its name sits at the edge.
    await jump(page, 18);
    await expect(page.locator("#W .we").first()).toHaveText("Mongols");
  });
});

/**
 * Run code against the page's own top-level functions.
 * @param {Page} page
 * @param {string} code
 * @returns {Promise<unknown>}
 */
const call = (page, code) => page.evaluate(code);

test("outlines are resampled and aligned for morphing", async ({ page }) => {
  await open(page);
  const square = "[[0,0],[10,0],[10,10],[0,10]]";
  expect(await call(page, `resample(${square}).length`)).toBe(96);
  expect(await call(page, `resample(${square})[24]`)).toEqual([10, 0]);
  // A closed outline gives the same points as an open one.
  expect(await call(page, `resample([...${square},[0,0]])`)).toEqual(
    await call(page, `resample(${square})`),
  );
  expect(await call(page, "resample([[5,5]])[95]")).toEqual([5, 5]);
  // An outline drawn the other way round is turned before it is matched.
  expect(
    await call(
      page,
      `(() => { const a = resample(${square}); return area(align(a, a.slice().reverse())) === area(a); })()`,
    ),
  ).toBe(true);
});

test("a name without a Persian translation stays as it is", async ({
  page,
}) => {
  await open(page, "?lang=fa");
  expect(await call(page, 'nm("Atlantis")')).toBe("Atlantis");
});

test("a battle far off the map gets no edge label", async ({ page }) => {
  await open(page);
  await call(
    page,
    `WARS.push({ y: -999, n: "Far", nf: "Far", s: [170, 80], w: 0, r: "", rf: "", u: "https://example.org/",
      p: [{ n: "North", f: "North", c: [150, 85] }] })`,
  );
  await page.keyboard.press("ArrowRight");
  await expect(battles(page).first()).toContainText("Far");
  await expect(page.locator("#W .wg").first().locator("path")).toHaveCount(1);
  await expect(page.locator("#W .we", { hasText: "North" })).toHaveCount(0);
});
