"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { api, explain } from "@/lib/api";
import { money, type Receipt } from "./Checkout";

type Details = {
  id: string;
  reference: string;
  total_paise: number;
  status: string;
  receipt: Receipt;
  recipient: string;
  sender: string;
  expires_at: string;
  delivered_at?: string;
  unlock_at?: string;
  token?: string;
  access?: string;
  intent?: string;
  upi?: string;
  payee?: string;
  support: string;
  whatsapp?: string;
  instructions: string;
  local: boolean;
  canPay: boolean;
  screenshotKiB: number;
  disabled: boolean;
  revoked: boolean;
  gift_id?: string;
  history: { status: string; created_at: string }[];
  payments: { status: string; note: string }[];
  requests: { kind: string; status: string; response: string }[];
};
const date = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }) + " IST";
function QR({ value, gift }: { value: string; gift?: Details }) {
  const [png, set] = useState("");
  useEffect(() => {
    let active = true;
    import("qrcode")
      .then((q) => q.toDataURL(value, { width: 650, margin: 4 }))
      .then((p) => {
        if (active) set(p);
      });
    return () => {
      active = false;
    };
  }, [value]);
  async function card() {
    if (!gift) return;
    const image = new window.Image();
    image.src = png;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1500;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff4ee";
    ctx.fillRect(0, 0, 1200, 1500);
    ctx.strokeStyle = "#d58185";
    ctx.lineWidth = 4;
    ctx.strokeRect(50, 50, 1100, 1400);
    ctx.textAlign = "center";
    ctx.fillStyle = "#8b2446";
    const line = (s: string, y: number, font: string) => {
      ctx.font = font;
      ctx.fillText(s, 600, y, 1040);
    };
    line("♥", 220, "110px Georgia");
    line("A surprise for", 320, "italic 64px Georgia");
    line(gift.recipient, 450, "bold 108px Georgia");
    ctx.drawImage(image, 300, 525, 600, 600);
    line("Scan to open your gift", 1210, "42px sans-serif");
    line("With love, " + gift.sender, 1340, "italic 62px Georgia");
    const a = document.createElement("a");
    a.download = gift.reference + "-greeting.png";
    a.href = canvas.toDataURL();
    a.click();
  }
  return png ? (
    <div className="qr-card stack">
      {gift && <h2>For {gift.recipient}</h2>}
      <Image
        src={png}
        alt={gift ? "Gift QR code" : "UPI payment QR code"}
        width={230}
        height={230}
        unoptimized
      />
      {gift && (
        <>
          <p>With love, {gift.sender}</p>
          <div className="row">
            <a href={png} download={gift.reference + ".png"}>
              Download QR code
            </a>
            <button onClick={card}>Download greeting card</button>
            <button onClick={() => window.print()}>Print gift card</button>
          </div>
        </>
      )}
    </div>
  ) : (
    <p>Preparing QR…</p>
  );
}
export default function Order({
  id,
  access,
}: {
  id?: string;
  access?: string;
}) {
  const router = useRouter();
  const [kind, choose] = useState("deletion");
  const [order, show] = useState<Details>(),
    [tip, note] = useState(""),
    [busy, wait] = useState(false);
  const load = useCallback(async () => {
    try {
      show(await api<Details>("details", { id, access }));
    } catch (e) {
      show(undefined);
      note(explain(e));
    }
  }, [id, access]);
  useEffect(() => {
    const first = setTimeout(load, 0);
    const refresh = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, 30000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);
  async function task(run: () => Promise<void>) {
    wait(true);
    note("");
    try {
      await run();
    } catch (e) {
      note(explain(e));
    } finally {
      wait(false);
    }
  }
  if (!order)
    return (
      <div className="wrap center stack">
        <p role="status">{tip || "Opening your order…"}</p>
        <Link href="/track-order">Track another order</Link>
      </div>
    );
  const o = order,
    gift = location.origin + "/gift/" + o.token;
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      note("Copied.");
    } catch {
      note("Select the link or ID to copy it.");
    }
  };
  return (
    <section className="wrap commerce">
      <small>
        {o.local ? "Local simulation · No money is collected · " : ""}
        {o.reference}
      </small>
      <h1>
        {o.token
          ? "Your surprise is ready!"
          : o.status === "PAYMENT_SUBMITTED"
            ? "Payment verification pending"
            : o.status === "AWAITING_PAYMENT"
              ? "Complete your order"
              : "Your order"}
      </h1>
      <p role="status">{tip}</p>
      <div className="columns">
        <div className="record stack">
          {o.token ? (
            <>
              <QR key={gift} value={gift} gift={o} />
              <a href={gift} target="_blank" rel="noreferrer">
                Preview gift · {gift}
              </a>
              <div className="row">
                <button onClick={() => copy(gift)}>Copy link</button>
                {navigator.share !== undefined && (
                  <button
                    onClick={() => task(() => navigator.share({ url: gift }))}
                  >
                    Share gift
                  </button>
                )}
                <a
                  href={"https://wa.me/?text=" + encodeURIComponent(gift)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Share on WhatsApp
                </a>
              </div>
              <p>
                {o.unlock_at && "Opens " + date(o.unlock_at) + " · "}Valid until{" "}
                {date(o.expires_at)}
              </p>
            </>
          ) : (
            <>
              <Image
                src={
                  o.receipt.preview || "/previews/" + o.receipt.slug + ".webp"
                }
                width={480}
                height={350}
                alt={o.receipt.name}
                className="cover"
              />
              <h2>{o.status.replaceAll("_", " ")}</h2>
              {o.disabled || o.revoked ? (
                <p>The gift link is unavailable.</p>
              ) : null}
              {o.payments[0]?.status === "failed" && (
                <p role="alert">Payment rejected · {o.payments[0].note}</p>
              )}
              {o.status === "PAYMENT_SUBMITTED" && (
                <p>
                  Please keep your receipt. You don’t need to pay again. This
                  page updates automatically.
                </p>
              )}
              {o.canPay ? (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    form.set("id", o.id);
                    if (access) form.set("access", access);
                    void task(async () => {
                      const res = await fetch("/api/submit", {
                        method: "POST",
                        body: form,
                      });
                      if (!res.ok) {
                        note((await res.json()).error);
                        return;
                      }
                      if (access) await load();
                      else router.push("/order-confirmation/" + o.id);
                    });
                  }}
                >
                  {o.local ? (
                    <strong>
                      Local simulation only. Enter a unique test reference.
                      Never transfer money.
                    </strong>
                  ) : o.intent && o.upi ? (
                    <>
                      <QR value={o.intent} />
                      <strong>
                        {o.payee} · {o.upi}
                      </strong>
                      <button type="button" onClick={() => copy(o.upi!)}>
                        Copy UPI ID
                      </button>
                      <a href={o.intent}>Pay {money(o.total_paise)} with UPI</a>
                    </>
                  ) : null}
                  <label>
                    Transaction reference
                    <input
                      name="reference"
                      required
                      minLength={8}
                      maxLength={35}
                      pattern="[a-zA-Z0-9]{8,35}"
                      placeholder="8–35 letters or digits"
                    />
                  </label>
                  <label>
                    Optional screenshot · JPG, PNG or WebP up to{" "}
                    {o.screenshotKiB / 1024} MiB
                    <input
                      type="file"
                      name="screenshot"
                      accept="image/jpeg,image/png,image/webp"
                    />
                  </label>
                  <button disabled={busy} className="btn">
                    Submit for verification
                  </button>
                </form>
              ) : (
                o.status === "AWAITING_PAYMENT" && (
                  <p>
                    Payments are paused. Contact support below to discuss your
                    order.
                  </p>
                )
              )}
            </>
          )}
        </div>
        <div className="stack">
          <div className="record stack">
            <h2>{o.receipt.name}</h2>
            <p>
              {o.recipient && "For " + o.recipient + " · "}
              {o.receipt.days} days
            </p>
            <strong className="between">
              Order total <span>{money(o.total_paise)}</span>
            </strong>
            {o.access && (
              <>
                <p>
                  Save your private order link. Anyone with it can view this
                  order and submit a payment reference.
                </p>
                <a href={"/order/" + o.access}>
                  {location.origin + "/order/" + o.access}
                </a>
              </>
            )}
            {access && (
              <Link href="/account/orders">My orders in this browser</Link>
            )}
            <h3>Order journey</h3>
            {o.history.map((h, i) => (
              <div key={i} className="between">
                <small>{h.status.replaceAll("_", " ")}</small>
                <span>{date(h.created_at)}</span>
              </div>
            ))}
            <button onClick={load}>Refresh order</button>
          </div>
          <div className="record stack">
            <h3>Need help?</h3>
            <p>{o.instructions}</p>
            <a href={"mailto:" + o.support + "?subject=" + o.reference}>
              Email {o.support}
            </a>
            {o.whatsapp && (
              <a
                href={
                  "https://wa.me/" +
                  o.whatsapp +
                  "?text=" +
                  encodeURIComponent("Help with " + o.reference)
                }
              >
                WhatsApp support
              </a>
            )}
            {!access && (
              <>
                {o.requests.map((r, i) => (
                  <p key={i}>
                    {r.kind} · {r.status} {r.response}
                  </p>
                ))}
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const values = new FormData(form);
                    void task(async () => {
                      await api("request", {
                        id: o.id,
                        ...Object.fromEntries(values),
                        rating: Number(values.get("rating")) || undefined,
                      });
                      form.reset();
                      choose("deletion");
                      note("Submitted for review.");
                      await load();
                    });
                  }}
                >
                  <label>
                    Request
                    <select
                      name="kind"
                      value={kind}
                      onChange={(e) => choose(e.target.value)}
                    >
                      <option value="deletion">Request deletion</option>
                      {o.token && o.status === "DELIVERED" && (
                        <option value="change">Request revision</option>
                      )}
                      {o.delivered_at && o.status !== "REFUNDED" && (
                        <option value="refund">Request refund</option>
                      )}
                      {o.delivered_at && o.status !== "REFUNDED" && (
                        <option value="review">Submit public review</option>
                      )}
                    </select>
                  </label>
                  <label hidden={kind !== "review"}>
                    Rating out of five
                    <input
                      name="rating"
                      type="number"
                      min="1"
                      max="5"
                      defaultValue="5"
                    />
                  </label>
                  <label>
                    Message
                    <textarea name="message" maxLength={2000} required />
                  </label>
                  <button disabled={busy}>Send request</button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
