// Read the fictional gift gallery and demos from loopback. No request from a phone
// is forwarded to Next.js, PostgreSQL, the filesystem or a user session.
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { readFile, readdir } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import qr from "qrcode";

export async function servePhone() {
  const address = Object.entries(networkInterfaces())
    .filter(
      ([name]) =>
        /wi-?fi|wireless|wlan|ethernet/i.test(name) &&
        !/virtual|vethernet/i.test(name),
    )
    .flatMap(([, ips]) => ips)
    .find(
      (ip) =>
        ip.family === "IPv4" &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address),
    );
  if (!address) throw Error("Connect to a private local network first.");
  const origin = "http://" + address.address + ":3088";
  let response;
  for (let attempt = 0; attempt < 45; attempt++) {
    try {
      response = await fetch("http://localhost:3102/preview");
      break;
    } catch {
      await sleep(500);
    }
  }
  if (!response?.ok)
    throw Error("Run npm run build before starting the phone preview.");
  const html = Buffer.from(await response.arrayBuffer());
  const slugs = Array.from(
    html.toString().matchAll(/href="\/demo\/([\w-]+)\?view=gallery"/g),
    (match) => match[1],
  );
  if (!slugs.length || html.includes('id="__next_error__"'))
    throw Error("The gift gallery could not load.");
  const page = ["text/html; charset=utf-8", html];
  const assets = new Map([
    ["/", page],
    ["/preview", page],
    ["/templates", page],
  ]);
  for (const slug of new Set(slugs)) {
    const path = "/demo/" + slug;
    const res = await fetch("http://localhost:3102" + path + "?view=gallery");
    const demo = Buffer.from(await res.arrayBuffer());
    if (
      !res.ok ||
      !demo.includes("All gifts") ||
      demo.includes('id="__next_error__"')
    )
      throw Error("Could not load " + path);
    assets.set(path, ["text/html; charset=utf-8", demo]);
  }
  const formats = {
    js: "text/javascript",
    css: "text/css",
    woff2: "font/woff2",
    webp: "image/webp",
    mp3: "audio/mpeg",
    txt: "text/plain",
  };
  async function add(route, path) {
    const mime = formats[path.split(".").pop()];
    if (mime) assets.set(route, [mime, await readFile(path)]);
  }
  for (const f of await readdir(".next/static", {
    recursive: true,
    withFileTypes: true,
  })) {
    if (f.isFile() && /\.(js|css|woff2)$/.test(f.name)) {
      const file = f.parentPath.replaceAll("\\", "/") + "/" + f.name;
      await add("/_next/static/" + file.split(".next/static/").pop(), file);
    }
  }
  for (const name of [
    ...slugs.map((slug) => "previews/" + slug + ".webp"),
    ...Array.from({ length: 6 }, (_, i) => "photo" + i + ".webp"),
    "previews/roses-still.webp",
    "previews/heart-still.webp",
    "audio/0.mp3",
    "audio/1.mp3",
    "audio/2.mp3",
    "new-year-notices.txt",
  ])
    await add("/" + name, "public/" + name);
  await qr.toFile(".next/phone.png", origin + "/", { width: 320, margin: 3 });
  const server = createServer((req, res) => {
    const entry = assets.get(req.url.split("?")[0]);
    if (
      !entry ||
      req.headers.host !== origin.slice(7) ||
      !["HEAD", "GET"].includes(req.method)
    ) {
      res.writeHead(404).end();
      return;
    }
    const [mime, body] = entry;
    const headers = {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "no-store",
    };
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    if (range && mime === "audio/mpeg") {
      const start = Number(range[1]),
        end = Math.min(body.length - 1, Number(range[2] || body.length - 1));
      if (start > end) {
        res.writeHead(416).end();
        return;
      }
      res
        .writeHead(206, {
          ...headers,
          "Accept-Ranges": "bytes",
          "Content-Length": end - start + 1,
          "Content-Range": "bytes " + start + "-" + end + "/" + body.length,
        })
        .end(body.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, { ...headers, "Content-Length": body.length }).end(body);
  });
  server.listen(3088, address.address, () =>
    console.log("Phone demo", origin + "/", "QR in .next/phone.png"),
  );
}
