import QRCode from "qrcode";
import sharp from "sharp";
import { manualUPI, enabled } from "../src/server/payment";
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
function testDb() {
  return new Client({
    user: "cwl",
    database: "postgres",
    port: 55439,
    host: "127.0.0.1",
    password: readFileSync(
      join(homedir(), ".connectwithlove/test/local.key"),
      "utf8",
    ),
  });
}
async function register(context: APIRequestContext, admin = false) {
  const email = randomUUID() + "@example.com";
  const { localCode } = await call(context, "register", {
    email,
    pass: randomUUID(),
  });
  await call(context, "verify", { email, code: localCode });
  if (admin) {
    const db = testDb();
    await db.connect();
    try {
      await db.query(
        "insert into user_roles(profile_id,role) select p.id,'admin' from profiles p join local_accounts a using(email) where a.verified and p.email=$1",
        [email],
      );
    } finally {
      await db.end();
    }
  }
  return email;
}
async function submitPayment(
  context: APIRequestContext,
  id: string,
  reference = randomUUID().replaceAll("-", ""),
  status = 200,
  photo = false,
) {
  const response = await context.post(origin + "/api/submit", {
    headers: { origin },
    multipart: {
      id,
      reference,
      ...(photo
        ? {
            screenshot: {
              name: "test.webp",
              mimeType: "image/webp",
              buffer: readFileSync("public/photo0.webp"),
            },
          }
        : {}),
    },
  });
  expect(response.status(), await response.text()).toBe(status);
  return reference;
}
async function approve(context: APIRequestContext, id: string, hold = false) {
  const { order } = await call(context, "admin", { area: "orders", id });
  const action = {
    op: "workflow",
    id,
    action: "approve",
    payment: order.payments[0].id,
    checked: true,
    hold,
  };
  await call(context, "admin-change", action);
  await call(context, "admin-change", action);
}
const accepted = {
  name: "Test Customer",
  email: "buyer@example.com",
  privacy: true,
  terms: true,
};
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
test("New Year background audio and song notes stay private through delivery", async ({
  request,
  playwright,
}) => {
  const staff = await playwright.request.newContext(),
    viewer = await playwright.request.newContext();
  try {
    const draft = await call(request, "open", { slug: "new-year" });
    const { id } = draft;
    const upload = await request.post(origin + "/api/upload?draft=" + id, {
      headers: { origin, "Content-Type": "audio/mpeg" },
      data: readFileSync("public/audio/1.mp3"),
    });
    expect(upload.ok()).toBeTruthy();
    const song = await upload.json();
    const content = {
      ...draft.content,
      name: "Reva",
      music: song.id,
      tracks: [
        { id: song.id, title: "Rain", note: "Our first walk", dedicate: true },
      ],
      protect: true,
    };
    await call(
      request,
      "save",
      {
        id,
        revision: 0,
        content: { ...content, photos: [{ id: song.id, caption: "" }] },
      },
      400,
    );
    await call(request, "save", {
      id,
      revision: 0,
      content,
      password: "our rainy day",
    });
    const recovered = await call(request, "open", { slug: "new-year", id });
    expect(recovered.content.photos).toEqual([]);
    expect(recovered.content.tracks).toEqual(content.tracks);
    await register(staff, true);
    const { orderId } = await call(request, "checkout", {
      ...accepted,
      id,
      revision: 1,
      expected: 24900,
    });
    await submitPayment(request, orderId);
    await approve(staff, orderId);
    const { token } = await call(request, "details", { id: orderId });
    const { data } = await call(viewer, "gift", {
      token,
      password: "our rainy day",
    });
    expect(data.songs[0].note).toBe("Our first walk");
    for (const url of [data.music[0], data.songs[0].src]) {
      expect((await viewer.get(origin + url)).headers()["content-type"]).toBe(
        "audio/mpeg",
      );
      expect((await staff.get(origin + url)).status()).toBe(404);
    }
    await call(request, "revoke", {
      id: (await call(request, "details", { id: orderId })).gift_id,
    });
    expect((await viewer.get(origin + data.music[0])).status()).toBe(404);
  } finally {
    await staff.dispose();
    await viewer.dispose();
  }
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
  const staff = await playwright.request.newContext();
  await register(staff, true);
  await call(request, "save", { id, revision: 1, content });
  const purchase = {
    ...accepted,
    id,
    revision: 2,
    expected: 49900,
    price: 1,
    payment_status: "paid",
  };
  await call(request, "checkout", { ...purchase, terms: false }, 400);
  const { orderId } = await call(request, "checkout", purchase);
  const { access } = await call(request, "details", { id: orderId });
  await call(request, "save", { id, revision: 2, content }, 403);
  await call(request, "delete-photo", { id: photo.id }, 403);
  const pending = (await call(stranger, "order", { access })).orders[0];
  expect(pending.token).toBeNull();
  expect(pending.total_paise).toBe(49900);
  const gift = { id: pending.gift_id };
  await call(stranger, "preview", gift, 403);
  await call(
    stranger,
    "admin-change",
    { op: "workflow", action: "approve", id: orderId },
    403,
  );
  await call(request, "disable", gift, 403);
  await call(
    stranger,
    "request",
    { id: orderId, kind: "change", message: "Please change" },
    403,
  );
  const db = testDb();
  await db.connect();
  try {
    let { token } = (
      await db.query("select token from gifts where id=$1", [gift.id])
    ).rows[0];
    await call(stranger, "gift", { token }, 404);
    await submitPayment(request, orderId);
    await approve(staff, orderId);
    token = (await call(request, "details", { id: orderId })).token;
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
    await call(request, "save", {
      id: next.id,
      revision: 0,
      content: scheduled,
    });
    const second = await call(request, "checkout", {
      ...accepted,
      id: next.id,
      revision: 1,
      expected: 14900,
    });
    await submitPayment(request, second.orderId);
    await approve(staff, second.orderId);
    const result = await call(stranger, "order", {
      access: (await call(request, "details", { id: second.orderId })).access,
    });
    await staff.dispose();
    expect(result.orders).toHaveLength(1);
    await call(stranger, "gift", { token: result.orders[0].token }, 423);
    const secret = readFileSync(
      join(homedir(), ".connectwithlove/test/local.key"),
      "utf8",
    );
    await db.query(
      "update orders set expires_at=now()-interval '1 hour' where id=$1",
      [orderId],
    );
    const preview = await request.post(origin + "/api/cleanup", {
      headers: {
        Authorization:
          "Bearer " +
          createHmac("sha256", secret).update("cleanup").digest("hex"),
      },
    });
    expect(await preview.json()).toMatchObject({ dryRun: true });
    expect(
      (await db.query("select id from gift_media where draft_id=$1", [id]))
        .rowCount,
    ).toBeGreaterThan(0);
    const cleanup = await request.post(origin + "/api/cleanup?apply=true", {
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
    expect((await db.query("select * from templates")).rowCount).toBe(17);
    await db.query("set role authenticated");
    expect((await db.query("select * from profiles")).rowCount).toBe(0);
    await expect(db.query("select * from gift_media")).rejects.toThrow(
      "permission denied",
    );
    await db.query("set role cwl_backend");
    expect(
      (await db.query(readFileSync("scripts/verify-database.sql", "utf8")))
        .rows[0],
    ).toEqual({
      protected_tables: true,
      triggers: true,
      draft_transfer: true,
      seeded_versions: true,
      restricted_login: true,
      founder_admin: false,
    });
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
  async function fits(view: typeof page) {
    const initial = view.viewportSize()!;
    for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
      await view.setViewportSize({ width, height: width >= 1024 ? 768 : 860 });
      expect
        .soft(
          await view.evaluate(() => document.documentElement.scrollWidth),
          new URL(view.url()).pathname.split("/")[1] + " at " + width,
        )
        .toBeLessThanOrEqual(width);
    }
    await view.setViewportSize(initial);
  }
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
  await page.getByLabel("Your name").fill("Asha");
  await fits(page);
  await page.screenshot({ path: "test-results/checkout.png", fullPage: true });
  await page.getByLabel(/I have permission/).check();
  await page.getByLabel(/I accept/).check();
  await page.getByLabel("Order email").fill("sender@example.com");
  await click("Create order");
  await page
    .getByLabel("Transaction reference")
    .fill(randomUUID().replaceAll("-", ""));
  await fits(page);
  await click("Submit for verification");
  await expect(page.getByText("Payment verification pending")).toBeVisible();
  const admin = await browser.newPage();
  await register(admin.request, true);
  const id = page.url().split("/").pop();
  await admin.goto("/admin/orders/" + id);
  await admin.getByLabel(/confirm the simulated/).check();
  await admin.getByRole("button", { name: "Approve payment" }).click();
  await expect(admin.getByText("DELIVERED · paid")).toBeVisible();
  await admin.goto("/admin");
  await expect(admin.getByText("Template popularity")).toBeVisible();
  await expect(admin.getByRole("link", { name: "Audit logs" })).toBeVisible();
  expect(
    await admin.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(1280);
  await fits(admin);
  await admin.screenshot({
    path: "test-results/operations.png",
    animations: "disabled",
  });
  await admin.setViewportSize({ width: 360, height: 800 });
  await admin.goto("/admin/orders");
  await expect(admin.getByRole("table")).toBeVisible();
  expect(
    await admin.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await fits(admin);
  await admin.close();
  await click("Refresh order");
  const download = page.waitForEvent("download");
  await page.getByText("Download QR code").click();
  expect((await download).suggestedFilename()).toContain(".png");
  const greeting = page.waitForEvent("download");
  await click("Download greeting card");
  expect((await greeting).suggestedFilename()).toContain("-greeting.png");
  await fits(page);
  await page.screenshot({ path: "test-results/delivery.png" });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  const link = await page.getByText(/Preview gift ·/).getAttribute("href");
  const expected = await QRCode.toBuffer(new URL(link!, origin).href, {
    width: 650,
    margin: 4,
  });
  const raw = (input: Buffer | string) =>
    sharp(input).greyscale().raw().toBuffer();
  expect(
    (await raw(await (await download).path())).equals(await raw(expected)),
  ).toBe(true);
  const recipient = await browser.newPage();
  const response = await recipient.goto(link!);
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
test("Registered checkout, scoped coupons, evidence review, manual delivery and support", async ({
  request,
  playwright,
}) => {
  const staff = await playwright.request.newContext(),
    other = await playwright.request.newContext();
  await register(staff, true);
  await register(request);
  const admin = (op: string, body: object, status = 200) =>
    call(staff, "admin-change", { op, ...body }, status);
  await call(request, "admin", { area: "payments" }, 403);
  await call(request, "admin-change", { op: "settings" }, 403);
  const code = "CWL" + randomUUID().slice(0, 8).toUpperCase();
  const coupon = {
    code,
    type: "percent",
    amount: 10,
    minimum: 4900,
    uses: 1,
    product: "CWL001",
    expires: new Date(Date.now() + 86400000).toISOString(),
  };
  await admin("coupon", coupon);
  const draft = await call(request, "open", { slug: "secret-letter" });
  await call(request, "save", {
    id: draft.id,
    revision: 0,
    content: { ...draft.content, name: "Priya" },
  });
  await call(request, "quote", { id: draft.id, code: "INVALID!" }, 400);
  const quote = await call(request, "quote", { id: draft.id, code });
  expect(quote.total).toBe(4410);
  const buy = {
    id: draft.id,
    code,
    ...accepted,
    expected: quote.total,
    revision: quote.revision,
  };
  await call(request, "checkout", { ...buy, expected: 1 }, 409);
  const [a, b] = await Promise.all([
    call(request, "checkout", buy),
    call(request, "checkout", buy),
  ]);
  expect(a.orderId).toBe(b.orderId);
  const id = a.orderId;
  const details = () => call(request, "details", { id });
  const info = await details();
  expect(info.reference).toMatch(/^CWL-\d{4}-\d{6,}$/);
  expect(info.intent).toBeUndefined();
  expect(info.access).toBeNull();
  await call(other, "details", { id }, 404);
  await call(other, "details", { reference: info.reference }, 404);
  await submitPayment(other, id, undefined, 403);
  const reference = await submitPayment(request, id, undefined, 200, true);
  await submitPayment(request, id, reference);
  expect((await details()).status).toBe("PAYMENT_SUBMITTED");
  const { order } = await call(staff, "admin", { area: "orders", id });
  expect(order.payments).toHaveLength(1);
  const payment = order.payments[0].id;
  const evidence = origin + "/api/evidence/" + payment;
  expect((await request.get(evidence)).status()).toBe(404);
  expect((await staff.get(evidence)).status()).toBe(200);
  await admin("workflow", { action: "approve", payment, id }, 400);
  await admin("workflow", { action: "publish", id }, 409);
  await admin("workflow", {
    action: "reject",
    payment,
    id,
    note: "No deposit found",
  });
  expect((await staff.get(evidence)).status()).toBe(404);
  expect((await details()).status).toBe("AWAITING_PAYMENT");
  await submitPayment(request, id, reference, 409);
  await submitPayment(request, id);
  await approve(staff, id, true);
  expect((await details()).token).toBeNull();
  for (const action of ["process", "ready", "publish", "publish"])
    await admin("workflow", { id, action });
  const delivered = await details();
  expect(delivered.token).toBeTruthy();
  expect(delivered.history.map((h: { status: string }) => h.status)).toEqual([
    "DRAFT",
    "AWAITING_PAYMENT",
    "PAYMENT_SUBMITTED",
    "AWAITING_PAYMENT",
    "PAYMENT_SUBMITTED",
    "PAYMENT_VERIFIED",
    "PROCESSING",
    "READY",
    "DELIVERED",
  ]);
  await call(request, "request", {
    kind: "change",
    id,
    message: "Please adjust timing",
  });
  expect((await details()).status).toBe("REVISION_REQUESTED");
  await admin("workflow", { id, action: "finishRevision" });
  await admin("workflow", { id, action: "extend", days: 3 });
  expect(
    Date.parse((await details()).expires_at) - Date.parse(delivered.expires_at),
  ).toBe(259200000);
  await call(request, "request", {
    kind: "review",
    id,
    rating: 5,
    message: "Great test gift",
  });
  const reviews = await call(staff, "admin", { area: "reviews", q: id });
  await admin("review", { id: reviews.rows[0].id, state: "feature" });
  const next = await call(request, "open", { slug: "secret-letter" });
  await call(request, "save", {
    id: next.id,
    revision: 0,
    content: { ...next.content, name: "Aman" },
  });
  await call(request, "quote", { id: next.id, code }, 409);
  await admin("coupon", {
    ...coupon,
    code: code + "F",
    type: "fixed",
    amount: 900,
  });
  expect(
    (await call(request, "quote", { id: next.id, code: code + "F" })).total,
  ).toBe(4000);
  const second = await call(request, "checkout", {
    ...buy,
    code: "",
    id: next.id,
    expected: 4900,
  });
  await submitPayment(request, second.orderId, reference, 409);
  await admin("workflow", { id: second.orderId, action: "cancel" });
  await call(request, "request", {
    kind: "refund",
    id,
    message: "Return payment",
  });
  await admin("workflow", {
    action: "refund",
    id,
    checked: true,
    note: randomUUID(),
  });
  await call(other, "gift", { token: delivered.token }, 404);
  await call(request, "request", {
    kind: "deletion",
    id,
    message: "Erase memories",
  });
  await admin("workflow", {
    action: "deleteGift",
    id,
    checked: true,
    note: info.reference,
  });
  expect((await details()).gift_id).toBeNull();
  await call(request, "support", {
    name: "Asha",
    email: "test@example.com",
    message: "Gift for a friend",
    custom: true,
    delivery: "2035-01-01",
    budget: 700,
    notes: "Purple",
    occasion: "Birthday",
  });
  await call(request, "support", {
    name: "Asha",
    email: "test@example.com",
    message: "Hello there",
    custom: false,
  });
  for (const area of [
    "overview",
    "payments",
    "analytics",
    "templates",
    "media",
    "reviews",
    "requests",
    "messages",
    "settings",
    "orders",
    "audit-logs",
    "customers",
    "gifts",
    "coupons",
  ])
    await call(staff, "admin", { area });
  const { config, live } = await call(staff, "admin", { area: "settings" });
  expect(live).toBe(false);
  await admin("settings", { config }, 400);
  await admin(
    "settings",
    { config: { ...config, UPI_PAYEE_NAME: "Test" }, confirm: "SAVE SETTINGS" },
    400,
  );
  await admin("settings", { config, confirm: "SAVE SETTINGS" });
  const templates = await call(staff, "admin", {
    area: "templates",
    q: "CWL001",
  });
  const { template: t, versions } = await call(staff, "admin", {
    area: "templates",
    id: templates.rows[0].id,
  });
  const v = versions.find((v: { published: boolean }) => v.published);
  const settings = {
    ...t,
    preview: "/previews/secret-letter.webp",
    photos: v.max_photos,
    days: v.validity_days,
    price: v.price_paise,
  };
  await admin(
    "template",
    { ...settings, preview: "https://example.com/unsafe.svg" },
    400,
  );
  await admin("template", settings);
  await staff.dispose();
  await other.dispose();
});
test("UPI intent encodes the exact amount and the production guard defaults to off", () => {
  // In-memory serialization only. Never open an intent or set a payment destination.
  const config = {
    UPI_ID: "",
    UPI_PAYEE_NAME: "Sample & Co",
    PAYMENT_ENABLED: true,
  };
  const reference = "CWL-2026-000000001";
  const url = new URL(manualUPI.intent(config, reference, 4410));
  expect(url.protocol).toBe("upi:");
  expect(url.hostname).toBe("pay");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    pa: "",
    pn: "Sample & Co",
    tr: reference,
    tn: reference,
    cu: "INR",
    am: "44.10",
  });
  expect(enabled("production", config, process.env)).toBe(false);
  expect(enabled("local", config, process.env)).toBe(false);
});
