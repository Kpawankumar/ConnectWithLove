import { test } from "node:test";
import assert from "node:assert/strict";
import { limits } from "../src/server/limits.ts";
import { settings } from "../src/server/env.ts";
import { enabled } from "../src/server/payment.ts";
import { guides } from "../src/config/landing.ts";
import { policies } from "../src/config/policies.ts";
import { randomBytes } from "node:crypto";

test("Private preview cannot accept a local database, demo credentials or test flags", () => {
  const saved = process.env;
  try {
    const key = () => randomBytes(32).toString("hex");
    const prod = {
      CWL_MODE: "production",
      CWL_ORIGIN: "https://example.test",
      SUPABASE_URL: "https://project.example.test",
      SUPABASE_PUBLISHABLE_KEY: key(),
      SUPABASE_SECRET_KEY: key(),
      DATABASE_URL: "postgresql://cwl_app@example.test/postgres",
      CWL_SIGNING_KEY: key(),
      CWL_CLEANUP_KEY: key(),
    };
    process.env = { ...prod };
    assert.equal(settings().CWL_MODE, "production");
    for (const override of [
      { CWL_TEST: "1" },
      { DEMO_PAYMENT: "true" },
      { CWL_LOCAL_DB: "local" },
      { CWL_CLEANUP_KEY: prod.CWL_SIGNING_KEY },
      { CWL_ORIGIN: "http://example.test" },
      { SUPABASE_SECRET_KEY: "" },
    ]) {
      process.env = { ...prod, ...override };
      assert.throws(settings);
    }
    const local = {
      CWL_MODE: "local",
      CWL_ORIGIN: "http://localhost:3101",
      CWL_LOCAL_DB: "postgres://cwl:" + key() + "@127.0.0.1:55439/postgres",
      CWL_PRIVATE_ROOT: "test",
      CWL_SIGNING_KEY: key(),
      NODE_ENV: "production",
    };
    process.env = local;
    assert.throws(settings);
    process.env = { ...local, CWL_TEST: "1", NETLIFY: "true" };
    assert.throws(settings);
  } finally {
    process.env = saved;
  }
});
test("Upload caps and retention reject unsafe overrides", () => {
  const saved = process.env;
  try {
    process.env = { CWL_MAX_UPLOADS: "2", CWL_EXPIRED_GRACE_DAYS: "0" };
    assert.equal(limits().uploads, 2);
    assert.equal(limits().grace, 0);
    for (const [name, value] of Object.entries({
      CWL_MEDIA_MIB: "1000",
      CWL_IMAGE_KIB: "4097",
      CWL_DRAFT_DAYS: "-1",
      CWL_MAX_VALIDITY_DAYS: "731",
      CWL_REQUESTS_PER_MINUTE: "0",
    })) {
      process.env = { [name]: value };
      assert.throws(limits);
    }
  } finally {
    process.env = saved;
  }
});
test("Payment collection fails closed even with a stored switch", () => {
  assert.equal(
    enabled(
      "production",
      { UPI_ID: "", UPI_PAYEE_NAME: "", PAYMENT_ENABLED: true },
      { PAYMENT_ENABLED: "true" },
    ),
    false,
  );
});
test("Each public guide and policy has its own title and content", () => {
  const pages = [...Object.values(guides), ...Object.values(policies)];
  assert.equal(new Set(pages.map((p) => p.title)).size, 11);
  for (const p of pages) assert.ok((p.sections || p.tips).length >= 2);
});
