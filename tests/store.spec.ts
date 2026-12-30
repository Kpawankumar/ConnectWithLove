import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { products } from "../src/data/products";
import { site, occasions, slugify } from "../src/config/site";
for (const width of [360, 390, 768, 1440]) {
  test("Store at " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 920 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(450);
    await page.screenshot({ path: "test-results/" + width + ".png" });
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const fits = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    await fits();
    await expect(page.locator("header nav a")).toHaveText([
      "How it works",
      "Track order",
    ]);
    for (const path of ["/", "/templates"]) {
      if (path !== "/") await page.goto(path);
      await expect(page.locator("article h3 a")).toHaveText([
        "New Year 2027",
        "Secret Love Letter",
        "Virtual Birthday Cake",
        "Our Love Story",
      ]);
      await expect(page.locator("article .btn")).toHaveText(
        Array(4).fill(["Preview", "Personalize"]).flat(),
      );
      await expect(page.getByRole("searchbox")).toHaveCount(0);
      await expect(page.locator("article img")).toHaveCount(4);
      await fits();
    }
    await page.locator("article").first().getByText("Personalize").click();
    await expect(page.locator(".editions strong")).toHaveText(["₹149", "₹249"]);
    await fits();
    await page.getByRole("link", { name: "Personalize Premium" }).click();
    await expect(page.getByLabel("Recipient’s name")).toBeVisible();
    await page.goto("/");
    await page
      .locator("article")
      .filter({ hasText: "Secret Love Letter" })
      .getByText("Personalize")
      .click();
    await button("Continue").click();
    await expect(page.getByText("Please enter a name.")).toBeVisible();
    await page.getByLabel("Recipient’s name").fill("Asha");
    await button("Continue").click();
    await page.getByLabel("Your message").fill("Happy birthday Asha!");
    await button("Continue").click();
    await page.locator("input[type=file]").setInputFiles("public/photo1.webp");
    await button("Upload photo").click();
    await button("Continue").click();
    await button("Continue").click();
    await button("Preview gift").click();
    await expect(page.getByText("For Asha")).toBeVisible();
    await button("Break wax seal").click();
    await button("Read letter").click();
    await expect(page.getByText("Happy birthday Asha!")).toBeVisible();
    await fits();
    await button("Edit").click();
    await page.goto("/custom-request");
    await page.getByLabel("Your name").fill("Asha");
    await page.locator("textarea").fill("Birthday & memories");
    await button("Prepare email").click();
    await expect(page.getByText("Open email app")).toHaveAttribute(
      "href",
      /Birthday%20%26/,
    );
    expect(errors).toEqual([]);
  });
}
test("Routes and products", async ({ request }) => {
  const paths = [
    ...Object.values(site.nav),
    ...Object.values(site.support),
    ...Object.values(site.policies),
    ...products.flatMap((p) => [p.preview, "/templates/" + p.slug]),
    ...occasions.map((o) => "/categories/" + slugify(o)),
  ];
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text()).not.toContain("NEXT_HTTP_ERROR_FALLBACK;404");
  }
  expect(await (await request.get("/missing")).text()).toContain(
    "Page not found",
  );
});
test("Reduced motion and accessibility", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of [
    "/",
    "/templates",
    "/templates/make-a-wish",
    "/contact",
  ]) {
    await page.goto(path);
    await expect(page.locator(".enter")).toHaveCSS("animation-name", "none");
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect
      .soft(
        violations.map((v) => [
          v.id,
          v.nodes[0].target,
          v.nodes[0].failureSummary,
        ]),
        path,
      )
      .toEqual([]);
  }
});

test("Curated anniversary gifts, album and FAQ", async ({ page }) => {
  await page.goto("/categories/anniversary");
  await expect(page.locator("article")).toHaveCount(2);
  await page
    .locator("article")
    .filter({ hasText: "Our Love Story" })
    .getByText("Preview")
    .click();
  await page.getByText("Follow our story").click();
  await page.getByRole("button", { name: "Next photo" }).click();
  await expect(page.getByText(/Another year of reaching/)).toBeVisible();
  await page.goto("/faq");
  await page.getByText("Can I edit a gift?").click();
  await expect(page.getByText(/Use Edit/)).toBeVisible();
});
