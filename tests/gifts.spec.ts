import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";
import {
  products,
  findProduct,
  schemas,
  storefront,
} from "../src/data/products";
import { existsSync } from "node:fs";
test("Registry and commercial limits", () => {
  expect(products).toHaveLength(17);
  expect(new Set(products.map((p) => p.slug)).size).toBe(17);
  expect(
    products.map((p) => [p.price, p.validityDays, p.maximumPhotos]),
  ).toEqual([
    [49, 7, 2],
    [99, 30, 5],
    [149, 30, 6],
    [99, 30, 5],
    [199, 90, 12],
    [199, 90, 12],
    [149, 30, 5],
    [249, 90, 10],
    [149, 30, 8],
    [99, 30, 4],
    [149, 30, 5],
    [99, 30, 8],
    [79, 30, 3],
    [299, 180, 20],
    [499, 180, 15],
    [249, 30, 12],
    [149, 30, 6],
  ]);
  products.forEach((p, i) => {
    expect(p.id).toBe("CWL" + String(i + 1).padStart(3, "0"));
    expect(schemas[p.id].safeParse(p.demo).success).toBeTruthy();
    expect(
      schemas[p.id].safeParse({ ...p.demo, templateVersion: 0 }).success,
    ).toBeFalsy();
    expect(
      schemas[p.id].safeParse({
        ...p.demo,
        photos: Array(p.maximumPhotos + 1).fill("photo"),
      }).success,
    ).toBeFalsy();
    expect(existsSync("public" + p.thumbnail)).toBeTruthy();
    p.legacy.forEach((slug) => expect(findProduct(slug)?.id).toBe(p.id));
  });
  const reasons = findProduct("reasons")!;
  expect(
    schemas[reasons.id].safeParse({
      ...reasons.demo,
      reasons: Array(101).fill("x"),
    }).success,
  ).toBeFalsy();
});
async function fits(page: Page) {
  expect(
    await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          ".world button,.world input,.world h1,.world h2,.world .portrait",
        ),
      ]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.left < -4 || r.right > innerWidth + 4);
        })
        .map((el) => el.outerHTML.slice(0, 90)),
    ),
  ).toEqual([]);
}
test.describe("Gift journeys", () => {
  test.use({ hasTouch: true });
  for (const p of products)
    test(p.id + " " + p.name, async ({ page, browserName }) => {
      const issues: string[] = [];
      page.on("pageerror", (e) => issues.push(e.message));
      page.on("console", (e) => {
        if (e.type() === "error") issues.push(e.text());
      });
      const btn = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const tap = async (...names: string[]) => {
        for (const name of names) await btn(name).tap();
      };
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(p.preview);
      await expect(page.locator(".experience>div")).toBeVisible();
      await expect(page.locator("header")).toBeHidden();
      await expect(page.locator("footer")).toBeHidden();
      await page.evaluate(() => document.fonts.ready);
      await fits(page);
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.effect?.getTiming().iterations !== Infinity)
            .map((a) => a.finished.catch(() => {})),
        ),
      );
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect
        .soft(
          scan.violations.map((v) => [
            v.id,
            v.nodes[0].target,
            v.nodes[0].failureSummary,
          ]),
        )
        .toEqual([]);
      await tap("Play music");
      await expect
        .poll(() =>
          page
            .locator("audio")
            .evaluate((a) => (a as HTMLAudioElement).currentTime),
        )
        .toBeGreaterThan(0);
      if (storefront.includes(p.slug) || p.slug === "new-year-classic")
        await tap("Pause music");
      else {
        await tap("Mute");
        await expect(page.locator("audio")).toHaveJSProperty("muted", true);
        await tap("Unmute", "Pause music");
        if (await btn("Fullscreen").count()) {
          if (browserName === "firefox") {
            // Playwright's Firefox touch emulation does not grant fullscreen activation.
            await btn("Fullscreen").click();
            await btn("Exit fullscreen").click();
          } else await tap("Fullscreen", "Exit fullscreen");
        }
      }
      switch (p.slug) {
        case "new-year":
        case "new-year-classic":
          await tap(
            "Start the countdown",
            "Skip countdown",
            "Look back with me",
          );
          await expect(page.locator(".ny figure")).toHaveCount(2);
          if (p.slug === "new-year") {
            await tap("Walk into the garden");
            await expect(
              page.locator(".ny-film[data-film=roses]"),
            ).toHaveAttribute("data-ready", "true");
            await tap("Pause scene", "Replay scene", "Reveal portrait");
            await expect(
              page.locator(".ny canvas:not(.ny-film)"),
            ).toHaveAttribute("data-ready", "true");
          }
          await tap("Find my letter", "Break the seal");
          await expect(page.locator("[data-ending]")).toContainText(p.message);
          if (p.slug === "new-year") {
            await tap("Light up the sky");
            await expect(
              page.locator(".ny-film[data-film=heart]"),
            ).toHaveAttribute("data-ready", "true");
            await tap("Show fireworks");
          } else await tap("Light up the sky");
          await expect(page.locator(".ny-year")).toHaveText("2027");
          break;
        case "secret-letter":
          await tap("Break wax seal", "Read letter");
          await expect(page.locator("[data-ending]")).toContainText(p.message);
          await tap("Turn the page", "Next photo");
          break;
        case "midnight-birthday":
          await tap(
            "Skip countdown",
            "Next photo",
            "Previous photo",
            "One last wish",
          );
          break;
        case "birthday-cake":
          await tap(
            "Turn on lights",
            "Light candles",
            "Make a wish",
            "Blow out candles",
            "Cut the cake",
            "See memories",
            "Next photo",
            "Read birthday letter",
          );
          break;
        case "gift-box":
          await tap(
            "Untie ribbon",
            "Lift lid",
            "Next photo",
            "Open the hidden note",
          );
          break;
        case "love-story":
          await page.getByText("Follow our story").tap();
          await tap("Next photo");
          break;
        case "scrapbook": {
          const book = page.locator(".book");
          await book.dispatchEvent("touchstart", {
            touches: [{ identifier: 0, clientX: 210, clientY: 200 }],
          });
          await book.dispatchEvent("touchend", {
            changedTouches: [{ identifier: 0, clientX: 60, clientY: 200 }],
          });
          await tap(
            "Previous page",
            "Turn page →",
            "Turn page →",
            "Turn page →",
          );
          break;
        }
        case "reasons":
          await tap("Random reason", "Next card");
          for (let i = 1; i < p.demo.reasons.length; i++)
            await tap(
              "Reveal card",
              i === p.demo.reasons.length - 1 ? "Read dedication" : "Next card",
            );
          break;
        case "universe":
          for (let i = 1; i <= p.demo.photos.length; i++)
            await tap("Star " + i, "Back to sky");
          await tap("Read the stars");
          break;
        case "playlist":
          await tap("Play", "Next track", "Previous track");
          await page.getByLabel("Seek").press("ArrowRight");
          await tap("Pause", "Read liner notes");
          break;
        case "scratch-card": {
          const c = page.locator("canvas");
          await expect
            .poll(() =>
              c.evaluate(
                (el) =>
                  (el as HTMLCanvasElement)
                    .getContext("2d")!
                    .getImageData(10, 10, 1, 1).data[3],
              ),
            )
            .toBe(255);
          for (let y = 20; y < 280 && (await c.count()); y += 38)
            for (let x = 20; x < 260 && (await c.count()); x += 38)
              await c.tap({ position: { x, y } });
          await tap(
            "Next card",
            "Reveal without scratching",
            "Collect surprise",
          );
          break;
        }
        case "puzzle": {
          await tap("Hint");
          const tiles = page.locator(".tiles button");
          await tiles.nth(0).tap();
          await tiles.nth(1).tap();
          if (await tiles.count()) {
            const first = await tiles.first().boundingBox(),
              last = await tiles.last().boundingBox();
            await page.mouse.move(first!.x + 20, first!.y + 20);
            await page.mouse.down();
            await page.mouse.move(last!.x + 20, last!.y + 20, { steps: 5 });
            await page.mouse.up();
          }
          for (let i = 0; i < 9 && (await tiles.count()); i++) {
            const contents = await tiles.allTextContents(),
              index = contents.indexOf(String(i + 1));
            if (index !== i) {
              await tiles.nth(i).press("Enter");
              await tiles.nth(index).press("Space");
            }
          }
          await expect(page.locator("[data-ending]")).toBeVisible();
          await tap("Replay", "Skip puzzle");
          break;
        }
        case "friendship":
          await tap(
            "Roll the evidence",
            "Next photo",
            "Start quiz",
            "One last selfie",
            "Chai and gossip",
          );
          await expect(page.getByText(/2\/2/)).toBeVisible();
          break;
        case "apology":
          await tap("Read my apology");
          await page.locator("summary").tap();
          await tap("I need time", "I’m ready to talk");
          break;
        case "cinema":
          await tap("Enter cinema");
          await page.locator(".viewer").first().tap();
          await page.locator(".posters button").first().tap();
          await tap("Next scene", "Chapters");
          await page.locator(".posters button").last().tap();
          await tap("Credits");
          break;
        case "wedding":
          await tap("Open invitation", "Next photo");
          await page.getByLabel("Your name").fill("Riya");
          await page.getByLabel("Attendance").selectOption("Attending");
          await tap("Preview RSVP");
          await expect(page.getByText(/Riya · Attending/)).toBeVisible();
          if (browserName === "chromium")
            await page
              .context()
              .grantPermissions(["clipboard-read", "clipboard-write"]);
          else
            await page.evaluate(() => {
              Object.defineProperty(navigator, "share", { value: undefined });
              Object.defineProperty(navigator, "clipboard", {
                value: undefined,
              });
            });
          await tap("Share invitation");
          if (browserName === "chromium")
            await expect(page.getByText("Invitation copied")).toBeVisible();
          else
            await expect(
              page.locator(".wedding [role=status]").last(),
            ).toContainText(p.demo.recipientName);
          break;
      }
      if (
        !["wedding", "secret-letter", "new-year", "new-year-classic"].includes(
          p.slug,
        )
      )
        await expect(page.locator("[data-ending]")).toContainText(p.message);
      await fits(page);
      await expect
        .poll(() =>
          page
            .locator(".world img")
            .evaluateAll((imgs) =>
              imgs.every((img) => (img as HTMLImageElement).naturalWidth > 0),
            ),
        )
        .toBeTruthy();
      await tap("Replay");
      await expect(page.locator(".experience>div")).toBeVisible();
      await expect(page.locator("audio")).toHaveJSProperty("paused", true);
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const width of [390, 768, 1440, 320]) {
        await page.setViewportSize({ width, height: 840 });
        await fits(page);
      }
      await page
        .getByRole("link", { name: "Personalize", exact: true })
        .click();
      if (p.slug.startsWith("new-year"))
        await page
          .getByRole("link", {
            name:
              p.slug === "new-year"
                ? "Personalize Premium"
                : "Personalize Classic",
          })
          .click();
      await page.locator('[name="name"]').fill("A".repeat(100));
      await tap("Continue");
      await page
        .locator('[name="message"]')
        .fill("A very long memory. ".repeat(200));
      await tap("Continue");
      if (p.slug !== "puzzle") await page.locator('[name="samples"]').uncheck();
      await tap("Continue", "Continue");
      await tap("Preview gift");
      await expect(btn("Edit")).toBeVisible();
      await expect(page.locator(".experience>div")).toBeVisible();
      await fits(page);
      if (p.slug === "secret-letter") {
        await tap("Break wax seal", "Read letter");
        await fits(page);
      }
      await tap("Edit");
      expect(issues).toEqual([]);
    });
});
test("Midnight celebration begins at Indian midnight without a skip", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2029-01-01T18:29:56Z") });
  await page.goto("/customize/midnight-birthday");
  await page.locator("[name=name]").fill("Reva");
  await page.locator("[name=date]").fill("2029-01-02");
  for (let i = 0; i < 4; i++)
    await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByText("Preview gift", { exact: true }).click();
  await expect(page.locator(".countdown")).toBeVisible();
  await page.clock.fastForward(5500);
  await expect(page.getByText("Happy birthday, Reva!")).toBeVisible();
});
test("Scratch with a mouse and use the accessible alternative", async ({
  page,
}) => {
  await page.goto("/demo/scratch-card");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + 30);
  await page.mouse.down();
  for (let i = 0; i < 7; i++)
    await page.mouse.move(box.x + (i % 2 ? 30 : 270), box.y + 30 + i * 40, {
      steps: 16,
    });
  await page.mouse.up();
  await expect(page.getByText("Next card")).toBeVisible();
  await page.getByText("Next card").click();
  await page
    .getByRole("button", { name: "Reveal without scratching" })
    .press("Enter");
  await expect(page.getByText("Collect surprise")).toBeVisible();
});
