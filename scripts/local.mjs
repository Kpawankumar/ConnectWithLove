import { spawnSync, spawn } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomBytes, createHmac } from "node:crypto";
import {
  mkdirSync,
  existsSync,
  readFileSync,
  writeFileSync,
  readdirSync,
} from "node:fs";
import pg from "pg";
const command = process.argv[2] || "dev";
const test = command === "test";
const dir = join(homedir(), ".connectwithlove", test ? "test" : "dev"),
  cluster = join(dir, "pg"),
  port = test ? 55439 : 55438;
mkdirSync(dir, { recursive: true, mode: 0o700 });
function run(bin, args) {
  const r = spawnSync(bin, args, {
    windowsHide: true,
    stdio: bin === "pg_ctl" ? "ignore" : "inherit",
  });
  if (r.error || r.status !== 0)
    throw new Error(
      bin + " failed. Install PostgreSQL client and server tools on PATH.",
    );
}
const key = join(dir, "local.key");
if (!existsSync(key))
  writeFileSync(key, randomBytes(32).toString("hex"), {
    mode: 0o600,
    flag: "wx",
  });
if (!existsSync(join(cluster, "PG_VERSION")))
  run("initdb", [
    "-D",
    cluster,
    "-U",
    "cwl",
    "--encoding=UTF8",
    "--locale=C",
    "--auth=scram-sha-256",
    "--pwfile=" + key,
  ]);
if (command === "stop") {
  run("pg_ctl", ["-D", cluster, "stop"]);
  process.exit();
}
if (
  spawnSync("pg_ctl", ["-D", cluster, "status"], { windowsHide: true })
    .status !== 0
)
  run("pg_ctl", [
    "-D",
    cluster,
    "-l",
    join(dir, "pg.log"),
    "-o",
    "-h 127.0.0.1 -p " + port,
    "-w",
    "start",
  ]);
const secret = readFileSync(key, "utf8").trim();
const url = "postgres://cwl:" + secret + "@127.0.0.1:" + port + "/postgres";
const db = new pg.Client({ connectionString: url });
await db.connect();
try {
  await db.query("begin");
  await db.query(
    "create table if not exists local_migrations(name text primary key)",
  );
  for (const file of [
    "scripts/local.sql",
    ...readdirSync("supabase/migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .map((f) => "supabase/migrations/" + f),
    "supabase/seed.sql",
    "scripts/local-grants.sql",
  ]) {
    if (
      (
        await db.query(
          "insert into local_migrations values($1) on conflict do nothing returning name",
          [file],
        )
      ).rowCount
    )
      await db.query(readFileSync(file, "utf8"));
  }
  await db.query("commit");
  console.log("Local PostgreSQL ready on loopback port", port);
} finally {
  await db.end();
}
if (command === "setup") process.exit();
const env = {
  ...process.env,
  CWL_MODE: "local",
  CWL_LOCAL_DB: url,
  CWL_PRIVATE_ROOT: dir,
  CWL_CLEANUP_KEY: createHmac("sha256", secret).update("cleanup").digest("hex"),
  CWL_SIGNING_KEY: createHmac("sha256", secret).update("media").digest("hex"),
  CWL_ORIGIN: "http://localhost:" + (test ? "3101" : "3000"),
};
const child = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    test ? "start" : "dev",
    "-H",
    "localhost",
    "-p",
    test ? "3101" : "3000",
  ],
  { stdio: "inherit", env, windowsHide: true },
);
child.on("exit", (code) => process.exit(code ?? 0));
