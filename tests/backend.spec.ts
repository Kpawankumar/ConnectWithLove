import { test, expect, type APIRequestContext } from "@playwright/test";
import { randomUUID, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { Client } from "pg";
import { initial, compose } from "../src/templates/draft";
import { products } from "../src/data/products";
const origin = "http://localhost:3101";
async function call(
  context: APIRequestContext,
  path: string,
  data: unknown = {},
  status = 200,
) {
  const result = await context.post(origin + "/api/" + path, {
    data: data as object,
    headers: { origin },
  });
  const out = await result.json();
  expect(result.status(), path + " " + (out.error || "")).toBe(status);
  return out;
}
test("All editor schemas and commercial data", () => {
  for (const p of products) {
    const draft = initial(p);
    draft.name = "Aria";
    expect(compose(p, draft).success, p.slug).toBeTruthy();
    expect(compose(p, { ...draft, name: "" }).success).toBeFalsy();
  }
});
test("Registration, verification, reset, session invalidation and restricted role", async ({
  request,
  playwright,
}) => {
  const other = await playwright.request.newContext();
  const email = randomUUID() + "@example.com",
    pass = "a long test passphrase";
  const draft = await call(request, "open", { slug: "secret-letter" });
  const { localCode } = await call(request, "register", {
    email,
    pass,
    role: "admin",
  });
  await call(request, "login", { email, pass }, 401);
  await call(request, "verify", { email, code: localCode });
  await call(request, "verify", { email, code: localCode }, 401);
  await call(request, "profile", { name: "Test", admin: true });
  const account = await call(request, "account");
  expect(account.user.admin).toBe(false);
  expect(account.drafts[0].id).toBe(draft.id);
  await call(request, "logout");
  await call(request, "profile", { name: "Other" }, 403);
  await call(request, "login", { email, pass });
  await call(other, "login", { email, pass });
  const reset = await call(request, "forgot", { email });
  await call(request, "reset", {
    email,
    code: reset.localCode,
    pass: "another passphrase",
  });
  await call(other, "profile", { name: "Other" }, 403);
  await call(other, "login", { email, pass }, 401);
  await call(other, "login", { email, pass: "another passphrase" });
  expect((await call(other, "account")).user.display_name).toBe("Test");
  await other.dispose();
});
test("Guest recovery, media isolation, passwords, payment, lifecycle and RSVP", async ({
  request,
  playwright,
}) => {
  const stranger = await playwright.request.newContext();
  const draft = await call(request, "open", { slug: "wedding" });
  const id = draft.id;
  await call(stranger, "account");
  await call(stranger, "open", { slug: "wedding", id }, 403);
  const content = { ...draft.content, name: "Diya", protect: true };
  await call(request, "save", {
    id,
    revision: 0,
    content,
    password: "special day",
  });
  await call(stranger, "save", { id, revision: 1, content }, 403);
  await call(request, "save", { id, revision: 0, content }, 409);
  const recovered = await call(request, "open", { slug: "wedding", id });
  expect(recovered.content.name).toBe("Diya");
  expect(JSON.stringify(recovered)).not.toContain("special day");
  async function upload(data: Buffer, code = 200) {
    const result = await request.post(origin + "/api/upload?draft=" + id, {
      headers: { origin, "content-type": "image/webp" },
      data,
    });
    expect(result.status()).toBe(code);
    return result.json();
  }
  await upload(Buffer.from("<svg/>"), 400);
  const img = readFileSync("public/photo0.webp");
  const first = await upload(img);
  expect((await request.get(first.src)).status()).toBe(200);
  expect((await stranger.get(origin + first.src)).status()).toBe(404);
  await call(stranger, "delete-photo", { id: first.id }, 403);
  await call(request, "delete-photo", { id: first.id });
  expect((await request.get(first.src)).status()).toBe(404);
  const photo = await upload(img);
  content.photos = [{ id: photo.id, caption: "A garden" }];
  const purchase = {
    id,
    revision: 1,
    content,
    email: "guest@example.com",
    price: 1,
    payment_status: "paid",
  };
  await call(
    request,
    "checkout",
    { ...purchase, content: { ...content, name: "" } },
    400,
  );
  const { access, orderId } = await call(request, "checkout", purchase);
  await call(request, "save", { id, revision: 2, content }, 403);
  await call(request, "delete-photo", { id: photo.id }, 403);
  const pending = (await call(stranger, "order", { access })).orders[0];
  expect(pending.token).toBeNull();
  expect(pending.total_paise).toBe(49900);
  const gift = { id: pending.gift_id };
  await call(stranger, "preview", gift, 403);
  await call(stranger, "simulate", gift, 403);
  await call(request, "disable", gift, 403);
  await call(
    stranger,
    "request",
    { id: orderId, kind: "change", message: "Please change" },
    403,
  );
  const db = new Client({
    user: "cwl",
    database: "postgres",
    port: 55439,
    host: "127.0.0.1",
    password: readFileSync(
      join(homedir(), ".connectwithlove/test/local.key"),
      "utf8",
    ),
  });
  await db.connect();
  try {
    const { token } = (
      await db.query("select token from gifts where id=$1", [gift.id])
    ).rows[0];
    await call(stranger, "gift", { token }, 404);
    await call(request, "simulate", gift);
    await call(stranger, "gift", { token }, 401);
    await call(stranger, "gift", { token, password: "wrong" }, 401);
    const { data } = await call(stranger, "gift", {
      token,
      password: "special day",
    });
    expect(data.recipientName).toBe("Diya");
    expect((await stranger.get(origin + data.photos[0])).status()).toBe(200);
    await call(stranger, "rsvp", { token, guest: "Leela", reply: "Attending" });
    expect((await call(request, "account")).replies[0].guest).toBe("Leela");
    await call(request, "revoke", gift);
    await call(stranger, "gift", { token }, 404);
    expect((await stranger.get(origin + data.photos[0])).status()).toBe(404);
    await call(request, "regenerate", gift);
    const fresh = (await call(stranger, "order", { access })).orders[0].token;
    expect(fresh).not.toBe(token);
    await call(stranger, "gift", { token: fresh }, 401);
    await db.query("update gifts set disabled=true where id=$1", [gift.id]);
    await call(stranger, "gift", { token: fresh }, 404);
    await db.query(
      "update gifts set disabled=false, expires_at=now()-interval '1 hour' where id=$1",
      [gift.id],
    );
    await call(stranger, "gift", { token: fresh }, 410);
    await call(request, "preview", gift);
    await expect(
      db.query("update gifts set snapshot='{}' where id=$1", [gift.id]),
    ).rejects.toThrow("immutable");
    const next = await call(request, "open", { slug: "puzzle" });
    const scheduled = {
      ...next.content,
      name: "Anya",
      unlock: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    };
    const second = await call(request, "checkout", {
      id: next.id,
      revision: 0,
      content: scheduled,
      email: "other@example.com",
    });
    const order = (await call(request, "order", { access: second.access }))
      .orders[0];
    await call(request, "simulate", { id: order.gift_id });
    const result = await call(stranger, "order", { access: second.access });
    expect(result.orders).toHaveLength(1);
    await call(stranger, "gift", { token: result.orders[0].token }, 423);
    const secret = readFileSync(
      join(homedir(), ".connectwithlove/test/local.key"),
      "utf8",
    );
    const cleanup = await request.post(origin + "/api/cleanup", {
      headers: {
        Authorization:
          "Bearer " +
          createHmac("sha256", secret).update("cleanup").digest("hex"),
      },
    });
    expect(cleanup.status()).toBe(200);
    expect(
      (await db.query("select id from gift_media where draft_id=$1", [id]))
        .rowCount,
    ).toBe(0);
    await db.query("set role anon");
    await expect(db.query("select * from gifts")).rejects.toThrow(
      "permission denied",
    );
    expect((await db.query("select * from templates")).rowCount).toBe(15);
    await db.query("set role authenticated");
    expect((await db.query("select * from profiles")).rowCount).toBe(0);
    await expect(db.query("select * from gift_media")).rejects.toThrow(
      "permission denied",
    );
    await db.query("set role cwl_backend");
    await expect(
      db.query(
        "insert into user_roles(profile_id,role) select id,'admin' from profiles limit 1",
      ),
    ).rejects.toThrow("row-level security");
    await expect(
      db.query("update gifts set snapshot='{}' where false"),
    ).rejects.toThrow("permission denied");
  } finally {
    await db.end();
    await stranger.dispose();
  }
});
test("Mobile registration, profile persistence and sign-out", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/auth");
  await click("Create account");
  await page
    .getByLabel("Email", { exact: true })
    .fill(randomUUID() + "@example.com");
  await page.getByLabel(/Password/).fill("a long test passphrase");
  await click("Create account");
  const prompt = page.getByText(/Local demo email/);
  await expect(prompt).toBeVisible();
  await page
    .getByLabel("Email code")
    .fill((await prompt.innerText()).split(" ").pop()!);
  await click("Verify email");
  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await page.getByLabel("Display name").fill("Neha");
  await click("Save profile");
  await expect(page.getByRole("heading", { name: "Neha" })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Display name")).toHaveValue("Neha");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await click("Sign out");
  await page.waitForURL("/");
  await page.goto("/account/profile");
  await expect(page.getByText("Sign in to edit your profile.")).toBeVisible();
});
test("Draft autosaves and recovers on reload", async ({ page }) => {
  await page.goto("/customize/gift-box");
  await page.getByLabel("Recipient’s name").fill("Devika");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Recipient’s name")).toHaveValue("Devika");
});
test("Checkout, local payment, QR and a separate recipient", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 390, height: 860 });
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/customize/secret-letter");
  await page.getByLabel("Recipient’s name").fill("Kavya");
  await click("Continue");
  await page.getByLabel("Your message").fill("See you by the lake");
  await click("Continue");
  await page
    .locator("input[type=file]")
    .setInputFiles(["public/photo0.webp", "public/photo1.webp"]);
  await click("Rotate right");
  await click("Upload photo");
  await click("Upload photo");
  await click("Move up");
  await page.getByLabel("Caption 1").fill("Our day");
  await click("Continue");
  await page.getByLabel("Enable animations").uncheck();
  await click("Continue");
  await page.getByLabel("Require a gift password").check();
  await page.locator("input[type=password]").fill("only for Kavya");
  await click("Preview gift");
  await click("Mobile");
  await click("Continue to checkout");
  await page.getByLabel("Order email").fill("sender@example.com");
  await click("Create order");
  await expect(page.getByText("Your order", { exact: true })).toBeVisible();
  await page.getByText("My orders in this browser").click();
  await click("Simulate payment locally");
  const download = page.waitForEvent("download");
  await click("Download QR code");
  expect((await download).suggestedFilename()).toContain(".png");
  const link = await page.locator('a[href^="/gift/"]').getAttribute("href");
  const recipient = await browser.newPage();
  const response = await recipient.goto(origin + link);
  expect(response?.headers()["x-robots-tag"]).toContain("noindex");
  expect(await response?.text()).not.toContain("See you by the lake");
  await recipient.getByLabel("Gift password").fill("only for Kavya");
  await recipient.getByRole("button", { name: "Open gift" }).click();
  await recipient.getByRole("button", { name: "Break wax seal" }).click();
  await recipient.getByRole("button", { name: "Read letter" }).click();
  await expect(recipient.getByText("See you by the lake")).toBeVisible();
  await recipient.getByText("Turn the page").click();
  await expect(recipient.getByText("Our day")).toBeVisible();
  await expect
    .poll(() =>
      recipient
        .locator(".portrait")
        .evaluate((el) => (el as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await recipient.close();
});
