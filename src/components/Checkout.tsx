"use client";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, explain } from "@/lib/api";
export const money = (p: number) =>
  "₹" +
  (p / 100).toLocaleString("en-IN", { minimumFractionDigits: p % 100 ? 2 : 0 });
export type Receipt = {
  name: string;
  slug: string;
  preview: string;
  price: number;
  discount: number;
  days: number;
  code: string;
};
type Quote = {
  receipt: Receipt;
  total: number;
  revision: number;
  customer: string;
  email: string;
  instructions: string;
  summary: {
    recipient: string;
    sender: string;
    photos: number;
    occasion: string;
    unlock?: string;
    protected: boolean;
  };
};
export default function Checkout({ id }: { id: string }) {
  const router = useRouter();
  const [quote, set] = useState<Quote>(),
    [code, coupon] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function run(order?: FormData) {
    wait(true);
    warn("");
    try {
      const result = await api<Quote & { orderId?: string }>(
        order ? "checkout" : "quote",
        {
          id,
          code,
          revision: quote?.revision,
          expected: quote?.total,
          ...(order
            ? {
                name: order.get("name"),
                email: order.get("email"),
                terms: order.has("terms"),
                privacy: order.has("privacy"),
              }
            : {}),
        },
      );
      if (result.orderId) router.push("/payment/" + result.orderId);
      else {
        set(result);
        coupon(result.receipt.code);
      }
    } catch (e) {
      warn(explain(e));
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    const timer = setTimeout(() => {
      api<Quote & { orderId?: string }>("quote", { id })
        .then((r) => {
          if (r.orderId) router.replace("/orders/" + r.orderId);
          else set(r);
        })
        .catch((e) => warn(explain(e)));
    }, 0);
    return () => clearTimeout(timer);
  }, [id, router]);
  if (!quote)
    return (
      <div className="wrap center stack">
        <p role="status">{error || "Checking your draft…"}</p>
        <Link href="/account/drafts">Return to drafts</Link>
      </div>
    );
  const { receipt: r, summary: s } = quote;
  return (
    <section className="wrap commerce">
      <small>
        01 · Review &nbsp; / &nbsp; 02 · Payment &nbsp; / &nbsp; 03 · Delivery
      </small>
      <h1>One last look</h1>
      <div className="columns">
        <div className="record stack">
          <Image
            src={r.preview}
            alt={r.name}
            width={450}
            height={300}
            className="cover"
          />
          <h2>{r.name}</h2>
          <strong>
            For {s.recipient} · From {s.sender}
          </strong>
          <p>
            {s.occasion} · {s.photos || "No personal"} photos ·{" "}
            {s.protected ? "Password protected" : "Private link"}
          </p>
          <p>
            {r.days} days from delivery or a later scheduled opening.
            {s.unlock &&
              " Opens " +
                new Date(s.unlock).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                }) +
                " IST."}
          </p>
          <Link href={"/customize/" + r.slug + "?draft=" + id}>
            Preview or edit gift
          </Link>
        </div>
        <form
          className="record stack"
          onSubmit={(e) => {
            e.preventDefault();
            void run(new FormData(e.currentTarget));
          }}
        >
          <h2>Delivery details</h2>
          <label>
            Your name
            <input
              required
              name="name"
              maxLength={100}
              defaultValue={quote.customer}
            />
          </label>
          <label>
            Order email
            <input
              required
              type="email"
              name="email"
              defaultValue={quote.email || ""}
            />
          </label>
          <p>{quote.instructions}</p>
          <label>
            Discount code
            <input
              value={code}
              onChange={(e) => coupon(e.target.value.toUpperCase())}
              maxLength={32}
            />
          </label>
          <button
            className="pink"
            type="button"
            disabled={busy}
            onClick={() => run()}
          >
            Apply discount
          </button>
          <div className="between">
            Gift <span>{money(r.price)}</span>
          </div>
          <div className="between">
            Discount <span>− {money(r.discount)}</span>
          </div>
          <strong className="between">
            Total payable <span>{money(quote.total)}</span>
          </strong>
          <label>
            <input type="checkbox" required name="privacy" /> I have permission
            to share these memories and acknowledge the{" "}
            <Link href="/privacy" target="_blank">
              privacy policy
            </Link>
            .
          </label>
          <label>
            <input type="checkbox" required name="terms" /> I accept the{" "}
            <Link href="/terms" target="_blank">
              terms
            </Link>
            . My personalization will be locked.
          </label>
          <p role="alert">{error}</p>
          <button disabled={busy || code !== r.code} className="btn">
            Create order
          </button>
        </form>
      </div>
    </section>
  );
}
