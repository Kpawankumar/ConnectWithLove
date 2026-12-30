// Capture reduced-motion views from our local renderer for devices without WebGL.
import { chromium } from "playwright";
import sharp from "sharp";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 900, height: 1350 },
    reducedMotion: "reduce",
  });
  await page.goto("http://localhost:3000/demo/new-year");
  await page.locator(".experience:not([inert]) .ny").waitFor();
  const press = async (...names) => {
    for (const name of names)
      await page.getByRole("button", { name, exact: true }).click();
  };
  await press(
    "Start the countdown",
    "Look back with me",
    "Walk into the garden",
  );
  for (const scene of ["roses", "heart"]) {
    const shot = page.locator(`canvas[data-film="${scene}"][data-ready=true]`);
    await shot.waitFor();
    await page.addStyleTag({
      content: ".world .controls,.ny-film-nav{opacity:0!important}",
    });
    await sharp(await shot.screenshot())
      .webp({ quality: 92 })
      .toFile("public/previews/" + scene + "-still.webp");
    if (scene === "roses")
      await press(
        "Reveal portrait",
        "Find my letter",
        "Break the seal",
        "Light up the sky",
      );
  }
} finally {
  await browser.close();
}
