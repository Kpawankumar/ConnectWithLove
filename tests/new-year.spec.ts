import { test, expect } from "@playwright/test";
for (const [slug, edition, price] of [
  ["new-year", "Premium", "₹249"],
  ["new-year-classic", "Classic", "₹149"],
]) {
  test(
    edition + " carries the chosen price through the private editor",
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: 390, height: 850 });
      await page.goto("/templates/new-year");
      await page.getByRole("link", { name: "Personalize " + edition }).click();
      await expect(page).toHaveURL(new RegExp("/customize/" + slug));
      await page.getByLabel("Recipient’s name").fill("Reva");
      const press = (name: string) =>
        page.getByRole("button", { name, exact: true }).click();
      await press("Continue");
      await page.getByLabel("Your message").fill("Meet me on our rooftop.");
      await press("Continue");
      if (edition === "Premium") {
        await page
          .locator("input[type=file]")
          .setInputFiles("public/photo0.webp");
        await press("Upload photo");
      } else await page.locator("[name=samples]").uncheck();
      await press("Continue");
      if (edition === "Premium") {
        const file = page.getByLabel("Add an MP3");
        await file.setInputFiles({
          name: "invalid.mp3",
          mimeType: "audio/mpeg",
          buffer: Buffer.from("not an mp3"),
        });
        await expect(
          page.getByText("Use a valid MP3 up to 8 MB."),
        ).toBeVisible();
        await file.setInputFiles("public/audio/2.mp3");
        await page.getByLabel("Song title").fill("An evening together");
        await page.getByLabel("Why this song?").fill("Our first drive home.");
        await page
          .getByRole("combobox", { name: "Background music" })
          .selectOption({ label: "An evening together" });
        await page.getByLabel("Playlist heading").fill("Our favourite songs");
        await page.getByLabel("Or dedicate a sample").selectOption("1");
      }
      await press("Continue");
      await press("Preview gift");
      await press("Start the countdown");
      await press("Look back with me");
      if (edition === "Premium") {
        await expect(page.locator(".ny figure")).toHaveCount(1);
        await expect(page.getByText("Our favourite songs")).toBeVisible();
        await expect(page.getByText("Our first drive home.")).toBeVisible();
        const src = await page
          .locator(".world audio")
          .first()
          .getAttribute("src");
        expect(src).toContain("/api/image/");
        const chunk = await page.request.get(src!, {
          headers: { range: "bytes=0-31" },
        });
        expect(chunk.status()).toBe(206);
        expect(chunk.headers()["content-type"]).toBe("audio/mpeg");
        expect((await chunk.body()).length).toBe(32);
        const stranger = await page.context().browser()!.newContext();
        try {
          expect(
            (
              await stranger.request.get(new URL(src!, page.url()).href)
            ).status(),
          ).toBe(404);
        } finally {
          await stranger.close();
        }
        await press("Play An evening together");
        await press("Pause An evening together");
        await press("Play Monsoon");
        await press("Pause Monsoon");
        await press("Walk into the garden");
        await expect(page.locator(".ny-film")).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Pause scene" }),
        ).toHaveCount(0);
        await press("Reveal portrait");
        await expect(page.locator(".ny canvas")).toHaveAttribute(
          "data-ready",
          "true",
        );
      } else await expect(page.locator(".ny figure")).toHaveCount(0);
      await press("Find my letter");
      await press("Break the seal");
      await expect(page.locator("[data-ending]")).toContainText(
        "Meet me on our rooftop.",
      );
      await press("Continue to checkout");
      await expect(
        page.getByRole("heading", { name: "New Year 2027 · " + edition }),
      ).toBeVisible();
      await expect(page.getByText("Total payable")).toContainText(price);
    },
  );
}
test("The preview gallery opens all four gifts, both New Year editions and a way back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview");
  await expect(page.locator(".preview-grid article")).toHaveCount(4);
  for (const slug of [
    "new-year",
    "new-year-classic",
    "secret-letter",
    "birthday-cake",
    "love-story",
  ]) {
    await page
      .locator('.preview-grid a[href="/demo/' + slug + '?view=gallery"]')
      .click();
    await expect(
      page.locator(".world." + slug + " .experience:not([inert])>div"),
    ).toBeVisible();
    await page.getByRole("link", { name: "All gifts" }).click();
    await expect(page).toHaveURL(/\/preview$/);
  }
});

test("A failed New Year draft can retry without leaving the editor", async ({
  page,
}) => {
  await page.route(
    "**/api/open",
    (r) => r.fulfill({ status: 404, json: { error: "Design unavailable." } }),
    { times: 1 },
  );
  await page.goto("/customize/new-year");
  await expect(
    page.getByRole("link", { name: /Preview New Year/ }),
  ).toHaveAttribute("href", "/demo/new-year");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByLabel("Recipient’s name")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Recipient’s name")).toBeVisible();
});
test("Archived gifts stay off the sitemap and recommendation pages", async ({
  request,
}) => {
  for (const path of [
    "/",
    "/templates",
    "/sitemap.xml",
    "/templates/secret-letter",
  ]) {
    const page = await request.get(path);
    expect(await page.text()).not.toContain("/demo/playlist");
  }
});

test("Full-screen animations scale to the viewport and fade back to the letter", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/new-year");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.locator(".experience:not([inert]) .ny").waitFor();
  await button("Fullscreen").click();
  await expect(button("Exit fullscreen")).toBeVisible();
  for (const step of [
    "Start the countdown",
    "Skip countdown",
    "Look back with me",
    "Walk into the garden",
  ])
    await button(step).click();
  await expect(page.locator(".ny")).toHaveClass(/ny-fading/);
  const film = page.locator("canvas.ny-film");
  await expect(film).toHaveAttribute("data-ready", "true");
  await button("Pause scene").click();
  await expect(page.locator(".ny")).toHaveCSS(
    "background-color",
    "rgb(0, 0, 0)",
  );
  await expect
    .poll(() =>
      film.evaluate(
        (el) =>
          !!document.fullscreenElement &&
          el.clientWidth === innerWidth &&
          el.clientHeight === innerHeight,
      ),
    )
    .toBe(true);
  await button("Exit fullscreen").click();
  await expect(button("Fullscreen")).toBeVisible();
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await expect
      .poll(() =>
        film.evaluate((el) => [
          el.clientWidth,
          el.clientHeight,
          innerWidth,
          innerHeight,
        ]),
      )
      .toEqual([width, 800, width, 800]);
  }
  await button("Reveal portrait").click();
  const garden = page.locator(".ny-garden");
  await expect(garden).toBeVisible();
  await expect
    .poll(() => garden.evaluate((el) => [el.clientWidth, el.clientHeight]))
    .toEqual([1440, 800]);
  await button("Find my letter").click();
  await expect(page.locator(".ny-sky")).toBeVisible();
  await expect(page.locator(".ny-veil")).toHaveCSS("opacity", "0");
});

test("Devices without WebGL still reach the portrait and finale", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(original, {
      apply(target, ctx, args) {
        return args[0] === "webgl2" ? null : Reflect.apply(target, ctx, args);
      },
    });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo/new-year");
  const press = async (...labels: string[]) => {
    for (const name of labels)
      await page.getByRole("button", { name, exact: true }).click();
  };
  await page.locator(".experience:not([inert]) .ny").waitFor();
  await press(
    "Start the countdown",
    "Look back with me",
    "Walk into the garden",
  );
  for (const name of ["roses", "heart"]) {
    const backup = page.locator(".ny-backup");
    await expect(backup).toHaveAttribute(
      "src",
      "/previews/" + name + "-still.webp",
    );
    await expect
      .poll(() =>
        backup.evaluate((el) => (el as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    if (name === "roses") {
      await press("Reveal portrait");
      await expect(page.locator(".ny-garden")).toHaveAttribute(
        "data-ready",
        "true",
      );
      await press("Find my letter", "Break the seal", "Light up the sky");
    } else await press("Show fireworks");
  }
  await expect(page.locator(".ny-year")).toHaveText("2027");
});
