import { test, expect, firefox, webkit, type Page } from "@playwright/test";
import { existsSync } from "node:fs";
import { products } from "../src/data/products";
import { guidePaths } from "../src/config/landing";
import { policies } from "../src/config/policies";
const origin = "http://localhost:3101";
test("Discovery lists only public canonical pages", async ({
  request,
  page,
}) => {
  const optimized = (path: string) =>
    request.get("/_next/image?w=640&q=75&url=" + encodeURIComponent(path));
  expect((await optimized("/previews/secret-letter.webp")).status()).toBe(200);
  expect((await optimized("/api/image/private")).status()).toBe(400);
  expect((await optimized("/api/evidence/private")).status()).toBe(400);
  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).not.toMatch(
    /\/(auth|gift\/|account|orders|checkout|customize|admin|wishlist|track-order|payment)/,
  );
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /gift/");
  for (const route of [
    "/auth",
    "/admin",
    "/account",
    "/track-order",
    "/gift/example",
    "/customize/secret-letter",
    "/wishlist",
  ]) {
    const response = await request.get(route);
    expect(response.headers()["x-robots-tag"], route).toContain("noindex");
    expect(response.headers()["cache-control"], route).toContain("no-store");
    expect(response.headers()["referrer-policy"]).toBe("no-referrer");
  }
  const titles = new Set<string>();
  for (const path of [
    ...guidePaths,
    ...Object.keys(policies),
    "templates/secret-letter",
  ]) {
    const url = origin + "/" + path;
    expect(map).toContain("<loc>" + url + "</loc>");
    const response = await page.goto(url);
    expect(response?.headers()["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      url,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /^http:\/\/localhost:3101\//,
    );
    const title = await page.title();
    expect(titles.has(title)).toBe(false);
    titles.add(title);
  }
  const schema = JSON.parse(
    await page
      .locator('script[type="application/ld+json"]')
      .first()
      .innerText(),
  );
  expect(schema).toMatchObject({
    "@type": "Product",
    sku: "CWL001",
    offers: { price: 49 },
  });
});
async function checkLayout(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  for (const path of [
    "/",
    "/templates",
    "/birthday-surprise",
    "/privacy",
    "/contact",
    "/templates/secret-letter",
    "/customize/secret-letter",
    ...products.map((p) => p.preview),
  ]) {
    const res = await page.goto(origin + path);
    expect(res?.status(), path).toBe(200);
    if (path.startsWith("/demo/"))
      await expect(page.locator(".experience>div")).toBeVisible();
    if (path.startsWith("/customize/"))
      await expect(page.getByLabel("Recipient’s name")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect
      .soft(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path + " " + width,
      )
      .toBeLessThanOrEqual(width);
  }
}
for (const [width, height] of [
  [320, 640],
  [360, 800],
  [390, 844],
  [430, 932],
  [768, 1024],
  [844, 390],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
]) {
  test(
    "Responsive pages and demos " + width + "×" + height,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await checkLayout(page, width, height);
    },
  );
}
for (const engine of [firefox, webkit]) {
  test(engine.name() + " mobile storefront, editor and demos", async () => {
    const executablePath = engine.executablePath();
    test.skip(
      !existsSync(executablePath),
      "Install " + engine.name() + " with Playwright",
    );
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ reducedMotion: "reduce" });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await checkLayout(page, 390, 844);
      await page.goto(origin + "/demo/secret-letter");
      await page.evaluate(() => document.fonts.ready);
      await page.getByRole("button", { name: "Break wax seal" }).click();
      await page.getByRole("button", { name: "Read letter" }).click();
      await expect(
        page.getByRole("button", { name: "Turn the page" }),
      ).toBeVisible();
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
    }
  });
}
test("Contact form validates a short message and confirms delivery to the local inbox", async ({
  page,
}) => {
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("Fictional Visitor");
  await page.getByLabel("Contact email").fill("visitor@example.test");
  await page.getByLabel("How can we help?").fill("Hi");
  const send = page.getByRole("button", { name: "Submit request" });
  await send.click();
  await expect(
    page.getByText("Write at least three characters."),
  ).toBeVisible();
  await page
    .getByLabel("How can we help?")
    .fill("How can I send a birthday invitation?");
  await send.click();
  await expect(
    page.getByText("Thank you. Your request has been received."),
  ).toBeVisible();
});
