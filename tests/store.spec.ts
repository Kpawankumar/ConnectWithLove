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
    await button("Tap to open").click();
    await button("Replay").click();
    await button("Play music").click();
    await button("Stop music").click();
    await button("Tap to open your letter").click();
    await page.getByRole("button", { name: /Seal it again/ }).click();
    if (width < 1180) {
      await button("Menu").click();
      await page.keyboard.press("Escape");
      await expect(button("Menu")).toBeFocused();
      await button("Menu").click();
      await page.getByRole("dialog").getByText("Explore Gifts").click();
    } else await page.locator("nav").getByText("Explore Gifts").click();
    await expect(page.locator("article")).toHaveCount(15);
    await fits();
    const search = page.getByRole("searchbox");
    await search.fill("impossible");
    await expect(page.getByText("No gifts match your search.")).toBeVisible();
    await search.clear();
    await search.pressSequentially("sunset");
    await expect(page.locator("article")).toHaveCount(1);
    await search.clear();
    if (width < 1180) await button("Filters").click();
    for (const [label, val] of [
      ["All occasions", "Love"],
      ["Any price", "49"],
      ["Gift type", "Letter"],
      ["Sort by", "Newest"],
    ]) {
      await page.getByRole("combobox", { name: label }).selectOption(val);
    }
    if (width < 1180) await button("Show 1 gifts").click();
    await expect(page).not.toHaveURL(/q=sunset/);
    await page.reload();
    await expect(page.locator("article")).toHaveCount(1);
    await button("Save to wishlist").click();
    await expect(button("Remove from wishlist")).toBeVisible();
    await page.locator("header").getByLabel("Wishlist").click();
    await expect(page.locator("article")).toHaveCount(1);
    await page.getByText("Customize", { exact: true }).click();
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

test("Occasion links, albums, clearing and price order", async ({ page }) => {
  await page.goto("/");
  await page.locator("#occasions").getByText("Anniversary").click();
  await expect(page.locator("article")).toHaveCount(4);
  await page
    .locator("article")
    .filter({ hasText: "Our Love Story" })
    .getByText("Live Demo")
    .click();
  await page.getByText("Follow our story").click();
  await page.getByRole("button", { name: "Next photo" }).click();
  await expect(page.getByText(/Another year of reaching/)).toBeVisible();
  await page.goto("/templates?price=49");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator("article")).toHaveCount(15);
  await page.getByLabel("Sort by").selectOption("Price: high to low");
  await expect(page.locator("article strong").first()).toHaveText("₹499");
  await page.getByLabel("Sort by").selectOption("Price: low to high");
  await expect(page.locator("article strong").first()).toHaveText("₹49");
  await page.goto("/faq");
  await page.getByText("Can I edit a gift?").click();
  await expect(page.getByText(/Use Edit/)).toBeVisible();
});
