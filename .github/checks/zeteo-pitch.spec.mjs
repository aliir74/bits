import { expect, test } from "./fixtures.mjs";

/** @typedef {import("@playwright/test").Page} Page */

let total = 0;

/** @param {Page} page @param {number} slide */
const expectSlide = async (page, slide) => {
  await expect(page.locator("#slide-counter")).toHaveText(
    `${slide} / ${total}`,
  );
  await expect(page.locator(".slide.is-active")).toHaveCount(1);
  await expect(page.locator(".nav-dot").nth(slide - 1)).toHaveClass(
    /is-active/,
  );
};

/** Let the slide transition and the wheel cooldown finish. @param {Page} page */
const settle = (page) => page.clock.runFor(2000);

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto("/zeteo-pitch/");
  total = await page.locator(".slide").count();
  expect(total).toBeGreaterThan(2);
  await expectSlide(page, 1);
  await settle(page);
});

test("keys move through the deck and stop at both ends", async ({ page }) => {
  for (const [key, slide] of /** @type {[string, number][]} */ ([
    ["ArrowRight", 2],
    ["ArrowDown", 3],
    [" ", 4],
    ["ArrowLeft", 3],
    ["ArrowUp", 2],
    ["a", 2],
    ["Home", 1],
    ["ArrowLeft", 1],
    ["End", total],
    ["ArrowRight", total],
  ])) {
    await page.keyboard.press(key);
    await expectSlide(page, slide);
    await settle(page);
  }
});

test("a key press during the transition is ignored", async ({ page }) => {
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expectSlide(page, 2);
});

test("a navigation dot opens its slide", async ({ page }) => {
  await page
    .getByRole("button", { name: "Go to slide 3", exact: true })
    .click();
  await expectSlide(page, 3);
});

test("the wheel moves one slide per gesture", async ({ page }) => {
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 100);
  await expectSlide(page, 2);
  await page.mouse.wheel(0, 100);
  await expectSlide(page, 2);
  await settle(page);
  await page.mouse.wheel(0, -100);
  await expectSlide(page, 1);
});

test("horizontal swipes move the deck", async ({ page }) => {
  /** @param {[number, number]} from @param {[number, number]} to */
  const swipe = (from, to) =>
    page.evaluate(([start, end]) => {
      for (const [type, [x, y]] of /** @type {const} */ ([
        ["touchstart", start],
        ["touchend", end],
      ])) {
        const touch = new Touch({
          identifier: 1,
          target: document.body,
          clientX: x,
          clientY: y,
        });
        document.body.dispatchEvent(
          new TouchEvent(type, {
            bubbles: true,
            touches: type === "touchstart" ? [touch] : [],
            changedTouches: [touch],
          }),
        );
      }
    }, /** @type {const} */ ([from, to]));
  await swipe([300, 100], [100, 110]);
  await expectSlide(page, 2);
  await swipe([300, 100], [100, 110]);
  await expectSlide(page, 2);
  await settle(page);
  await swipe([100, 100], [300, 110]);
  await expectSlide(page, 1);
  await settle(page);
  await swipe([300, 100], [280, 100]);
  await swipe([300, 100], [200, 400]);
  await expectSlide(page, 1);
});

test("a touch that began outside the page is ignored", async ({ page }) => {
  await page.evaluate(() => {
    const touch = new Touch({ identifier: 1, target: document.body });
    document.body.dispatchEvent(
      new TouchEvent("touchend", { bubbles: true, changedTouches: [touch] }),
    );
  });
  await expectSlide(page, 1);
});
