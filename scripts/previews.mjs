import { chromium } from "playwright";
import sharp from "sharp";
import { readdir } from "node:fs/promises";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 600, height: 740 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (e) => console.error(e.message));
  const dirs = await readdir("src/templates", { withFileTypes: true });
  for (const dir of dirs.filter((x) => x.isDirectory())) {
    const slug = dir.name;
    if (process.argv[2] && slug !== process.argv[2]) continue;
    await page.goto("http://localhost:3000/demo/" + slug);
    await page.locator(".experience > div").first().waitFor({ timeout: 9000 });
    if (slug === "birthday-cake")
      for (const name of ["Turn on lights", "Light candles"])
        await page.getByRole("button", { name }).click();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    await page.addStyleTag({
      content:
        ".controls{visibility:hidden}.experience{padding:8px 20px}.experience>.flow{gap:12px}.world h1{font-size:42px}.world .eyebrow{letter-spacing:.12em}.playlist .sleeve{width:220px;margin:6px}.playlist .flow>button,.puzzle p,.puzzle .inline,.reasons .inline,.scratch-card .flow>button,.scrapbook .inline{display:none}.puzzle .tiles{width:330px}.scrapbook .book{width:370px}.world .invitation{padding:30px 16px;gap:12px}.world .invitation img{width:100px}.world .balloons i:nth-child(odd){left:7%}.world .balloons i:nth-child(even){right:7%}.world .balloons{opacity:1}.world .orbit{width:360px}.world .pathway{margin:0}.world .pathway>div{padding:16px 0}.world.love-story .flow{padding-top:48px}",
    });
    if (slug === "new-year") {
      await page.addStyleTag({
        content:
          ".ny-stage{padding:0;gap:16px}.world .ny .ny-stage button.primary,.ny-hand{display:none}.world .ny h1{font-size:78px}.ny:before{background:radial-gradient(ellipse,#180e3599,transparent 65%)}.ny-sky{height:80%;top:10%}.ny-date{color:#fff}.ny .ny-stage{transform:translateY(5px)}",
      });
    }
    const y = slug === "love-story" ? 80 : 132;
    const buffer = await page.screenshot({
      clip: { x: 0, y, width: 600, height: 520 },
    });
    await sharp(buffer)
      .webp({ quality: 90 })
      .toFile("public/previews/" + slug + ".webp");
    if (slug === "new-year")
      await sharp(buffer)
        .webp({ quality: 90 })
        .toFile("public/previews/new-year-classic.webp");
    console.log(slug);
  }
} finally {
  await browser.close();
}
