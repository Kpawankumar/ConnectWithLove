"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, explain } from "@/lib/api";
import { occasions } from "@/config/site";
import { products, findProduct } from "@/data/products";
import Engine from "@/templates/Engine";
import type { GiftData } from "@/templates/model";
import { money } from "./Checkout";
const sections = [
  "overview",
  "orders",
  "payments",
  "templates",
  "customers",
  "gifts",
  "media",
  "reviews",
  "coupons",
  "requests",
  "messages",
  "analytics",
  "settings",
  "audit-logs",
];
const label = (s: string) =>
  s
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll(/[_-]/g, " ")
    .replace(/paise$/, "")
    .replace(/^./, (v) => v.toUpperCase());
const path = (s: string) => (s === "overview" ? "/admin" : "/admin/" + s);
const date = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " IST";
type Row = Record<string, string | number | boolean | null> & { id: string };
type Version = {
  version: number;
  renderer_version: number;
  price_paise: number;
  validity_days: number;
  max_photos: number;
  published: boolean;
};
type Detail = {
  id: string;
  reference: string;
  email: string;
  customer_name: string;
  receipt: {
    name: string;
    days: number;
    code?: string;
    price: number;
    discount: number;
    version: number;
  };
  total_paise: number;
  status: string;
  payment_status: string;
  gift_id?: string;
  revoked: boolean;
  disabled: boolean;
  expires_at: string;
  delivered_at?: string;
  snapshot?: GiftData;
  payments: {
    id: string;
    provider: string;
    reference: string;
    status: string;
    evidence: boolean;
    amount_paise: number;
    note: string;
  }[];
  history: { created_at: string; status: string; actor: string }[];
};
type Data = {
  rows?: Row[];
  total: number;
  stats?: Record<string, string>;
  order?: Detail;
  config?: Record<string, string | boolean | number>;
  live?: boolean;
  template?: {
    id: string;
    slug: string;
    name: string;
    description: string;
    categories: string[];
    preview: string;
    published: boolean;
    featured: boolean;
  };
  versions: Version[];
  defaultDays: number;
};
type Run = (body: Record<string, unknown>, apiName?: string) => void;
const form = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return new FormData(e.currentTarget);
};
function format(key: string, value: unknown) {
  if (value == null) return "—";
  if (key.endsWith("_paise")) return money(Number(value));
  if (key.endsWith("_at")) return date(String(value));
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
function download(rows: Row[]) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]).filter((k) => k !== "_total");
  const field = (value: unknown) => {
    let s = String(value ?? "");
    if (/^[\s]*[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const csv = [
    keys.join(","),
    ...rows.map((row) => keys.map((k) => field(row[k])).join(",")),
  ].join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "orders.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function Admin({
  area,
  id,
  local,
}: {
  area: string;
  id?: string;
  local: boolean;
}) {
  const router = useRouter();
  const [data, set] = useState<Data>(),
    [notice, note] = useState(""),
    [busy, wait] = useState(false);
  const [page, go] = useState(1),
    [q, search] = useState(""),
    [status, filter] = useState("");
  const [preview, view] = useState<GiftData>();
  const load = useCallback(async () => {
    try {
      set(await api<Data>("admin", { area, id, q, status, page }));
    } catch (e) {
      set(undefined);
      note(explain(e));
    }
  }, [area, id, q, status, page]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  const run: Run = async (body, op = "admin-change") => {
    if (busy) return;
    wait(true);
    note("");
    try {
      await api(op, body);
      await load();
      note("Saved.");
    } catch (e) {
      note(explain(e));
    } finally {
      wait(false);
    }
  };
  if (preview)
    return <Engine data={preview} mode="editor" edit={() => view(undefined)} />;
  const rows = data?.rows || [];
  const keys = Object.keys(rows[0] || {}).filter(
    (k) => !["id", "_total", "order_id"].includes(k),
  );
  return (
    <div className="operations">
      <aside>
        <strong>Studio admin</strong>
        <nav aria-label="Administration">
          {sections.map((s) => (
            <Link
              key={s}
              aria-current={area === s ? "page" : undefined}
              href={path(s)}
            >
              {label(s)}
            </Link>
          ))}
        </nav>
        <select
          aria-label="Admin page"
          value={area}
          onChange={(e) => router.push(path(e.target.value))}
        >
          {sections.map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
        <Link href="/account">My account ↗</Link>
      </aside>
      <section>
        <small>
          ConnectWithLove / Operations{" "}
          {local && "· Local simulation · No real payments"}
        </small>
        <h1>{label(area)}</h1>
        <p role="status" aria-live="polite">
          {busy ? "Saving…" : notice || (!data ? "Loading…" : "")}
        </p>
        {data && (
          <fieldset disabled={busy}>
            {data.stats && (
              <>
                <div className="metrics">
                  {Object.entries(data.stats).map(([key, v]) => (
                    <div key={key}>
                      <small>
                        {key === "average_paise"
                          ? "Average order"
                          : key === "revenue_paise"
                            ? "Verified revenue"
                            : key === "storage_bytes"
                              ? "Storage used"
                              : label(key)}
                      </small>
                      <strong>
                        {key === "storage_bytes"
                          ? (Number(v) / 1048576).toFixed(2) + " MiB"
                          : format(key, v)}
                      </strong>
                    </div>
                  ))}
                </div>
                <h2>Template popularity</h2>
              </>
            )}
            {data.config && <Settings data={data} run={run} />}
            {data.template && <TemplateForm data={data} run={run} />}
            {data.order && <OrderPanel o={data.order} run={run} view={view} />}
            {area === "coupons" && <Coupon run={run} />}
            {data.rows && !data.stats && (
              <form
                className="filters"
                onSubmit={(e) => {
                  const f = form(e);
                  search(String(f.get("q")).trim());
                  filter(String(f.get("status")).trim());
                  go(1);
                }}
              >
                <input
                  name="q"
                  aria-label="Search"
                  placeholder="Search records"
                  maxLength={100}
                />
                {area !== "audit-logs" && (
                  <input
                    name="status"
                    aria-label="Filter by status"
                    placeholder="Exact status"
                    maxLength={48}
                  />
                )}
                <button>Filter</button>
                {area === "orders" && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const result = await api<Data>("admin", {
                          area,
                          q,
                          status,
                          exportCsv: true,
                        });
                        download(result.rows || []);
                      } catch (e) {
                        note(explain(e));
                      }
                    }}
                  >
                    Export CSV
                  </button>
                )}
              </form>
            )}
            {data.rows &&
              (rows.length ? (
                <div className="table-scroll" tabIndex={0}>
                  <table>
                    <caption className="sr-only">{label(area)} records</caption>
                    <thead>
                      <tr>
                        {keys.map((k) => (
                          <th scope="col" key={k}>
                            {label(k)}
                          </th>
                        ))}
                        <th scope="col">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.id}>
                          {keys.map((k) => (
                            <td key={k}>
                              {k === "status" ? (
                                <span className="pill">{String(r[k])}</span>
                              ) : (
                                format(k, r[k])
                              )}
                            </td>
                          ))}
                          <td>
                            {area === "templates" || data.stats ? (
                              <Link href={"/admin/templates/" + r.id}>
                                Manage
                              </Link>
                            ) : area === "orders" || r.order_id ? (
                              <Link
                                href={"/admin/orders/" + (r.order_id || r.id)}
                              >
                                Open order
                              </Link>
                            ) : null}
                            {area === "reviews" &&
                              ["approve", "feature", "reject"].map((state) => (
                                <button
                                  key={state}
                                  onClick={() =>
                                    run({ op: "review", id: r.id, state })
                                  }
                                >
                                  {label(state)}
                                </button>
                              ))}
                            {area === "coupons" && r.status !== "expired" && (
                              <button
                                onClick={() =>
                                  run({
                                    op: "couponState",
                                    id: r.id,
                                    enabled: r.status !== "active",
                                  })
                                }
                              >
                                {r.status === "active" ? "Disable" : "Enable"}
                              </button>
                            )}
                            {["requests", "messages"].includes(area) &&
                              !!r.email && (
                                <a
                                  href={
                                    "mailto:" +
                                    encodeURIComponent(String(r.email))
                                  }
                                >
                                  Reply by email
                                </a>
                              )}
                            {["requests", "messages"].includes(area) &&
                              r.status === "open" && (
                                <form
                                  onSubmit={(e) =>
                                    run({
                                      op: area.slice(0, -1),
                                      id: r.id,
                                      response: form(e).get("response"),
                                    })
                                  }
                                >
                                  <textarea
                                    required
                                    aria-label="Resolution"
                                    placeholder="Resolution"
                                    maxLength={1000}
                                  />
                                  <button>Resolve</button>
                                </form>
                              )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>No matching records.</p>
              ))}
            {data.rows && !data.stats && (
              <div className="filters">
                <button disabled={page === 1} onClick={() => go(page - 1)}>
                  Previous
                </button>
                <span>
                  Page {page} · {data.total} records
                </span>
                <button
                  disabled={page * 12 >= data.total}
                  onClick={() => go(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </fieldset>
        )}
      </section>
    </div>
  );
}

function OrderPanel({
  o,
  run,
  view,
}: {
  o: Detail;
  run: Run;
  view: (data: GiftData) => void;
}) {
  const act = (action: string, fields: Record<string, unknown> = {}) =>
    run({ op: "workflow", id: o.id, action, ...fields });
  const step: Record<string, string> = {
    AWAITING_PAYMENT: "cancel",
    PAYMENT_VERIFIED: "process",
    PROCESSING: "ready",
    READY: "publish",
    REVISION_REQUESTED: "finishRevision",
  };
  const manage = (op: string) => run({ id: o.gift_id }, op);
  return (
    <div className="stack">
      <Link href="/admin/orders">← Orders</Link>
      <article>
        <h2>{o.reference}</h2>
        <p>
          {o.customer_name} · {o.email}
        </p>
        <p>
          {o.receipt.name} · v{o.receipt.version} · {o.receipt.days} days
        </p>
        <strong>
          {money(o.receipt.price)} − {money(o.receipt.discount)}{" "}
          {o.receipt.code} = {money(o.total_paise)}
        </strong>
        <p>
          {o.status} · {o.payment_status}
        </p>
        {step[o.status] && (
          <button
            onClick={() => {
              if (
                o.status !== "AWAITING_PAYMENT" ||
                confirm("Cancel this unpaid order?")
              )
                act(step[o.status]);
            }}
          >
            {o.status === "REVISION_REQUESTED"
              ? "Finish revision"
              : label(step[o.status])}
          </button>
        )}
      </article>
      {o.payments.map((p) => (
        <article key={p.id}>
          <h3>
            {p.provider} · {p.status}
          </h3>
          <strong>
            {p.reference} · {money(p.amount_paise)}
          </strong>
          <p>{p.note}</p>
          {p.evidence && (
            <a href={"/api/evidence/" + p.id} target="_blank" rel="noreferrer">
              Inspect private screenshot
            </a>
          )}
          {p.status === "pending" && (
            <>
              <form
                onSubmit={(e) => {
                  const f = form(e);
                  act("approve", {
                    payment: p.id,
                    checked: f.has("checked"),
                    hold: f.has("hold"),
                  });
                }}
              >
                <label>
                  <input type="checkbox" name="checked" required />
                  {p.provider === "simulation"
                    ? "I confirm the simulated receipt."
                    : "I independently verified the reference and exact amount in the receiving account."}
                </label>
                <label>
                  <input type="checkbox" name="hold" /> Hold for manual
                  processing
                </label>
                <button>Approve payment</button>
              </form>
              <form
                onSubmit={(e) =>
                  act("reject", { payment: p.id, note: form(e).get("note") })
                }
              >
                <label>
                  Reason visible to customer
                  <input required name="note" maxLength={300} />
                </label>
                <button>Reject payment</button>
              </form>
            </>
          )}
        </article>
      ))}
      {o.snapshot && (
        <article>
          <h3>Personalization</h3>
          <p>
            {o.snapshot.senderName} → {o.snapshot.recipientName}
          </p>
          <p>{o.snapshot.message}</p>
          <button onClick={() => view(o.snapshot!)}>Preview gift</button>
          {o.delivered_at && (
            <>
              <p>Valid until {date(o.expires_at)}</p>
              <button onClick={() => manage(o.disabled ? "enable" : "disable")}>
                {o.disabled ? "Enable" : "Disable"} gift
              </button>
              {!o.disabled &&
                o.payment_status === "paid" &&
                o.status !== "EXPIRED" && (
                  <>
                    {!o.revoked && (
                      <button onClick={() => manage("revoke")}>
                        Revoke link
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (confirm("Invalidate the previous link and QR?"))
                          manage("regenerate");
                      }}
                    >
                      Regenerate link
                    </button>
                    <form
                      onSubmit={(e) =>
                        act("extend", { days: Number(form(e).get("days")) })
                      }
                    >
                      <label>
                        Extra days
                        <input
                          type="number"
                          min="1"
                          max="730"
                          name="days"
                          required
                        />
                      </label>
                      <button>Extend validity</button>
                    </form>
                  </>
                )}
            </>
          )}
          <details>
            <summary>Fulfill deletion request</summary>
            <form
              onSubmit={(e) =>
                act("deleteGift", { note: form(e).get("ref"), checked: true })
              }
            >
              <label>
                Type order reference to permanently erase gift content
                <input required name="ref" />
              </label>
              <button>Delete requested gift</button>
            </form>
          </details>
        </article>
      )}
      {o.payment_status === "paid" && (
        <article>
          <h3>Record external refund</h3>
          <form
            onSubmit={(e) =>
              act("refund", { checked: true, note: form(e).get("ref") })
            }
          >
            <label>
              Refund reference
              <input name="ref" minLength={6} required />
            </label>
            <label>
              <input type="checkbox" required /> I already returned the full
              amount outside this app.
            </label>
            <button>Record refund</button>
          </form>
        </article>
      )}
      <article>
        <h3>History</h3>
        {o.history.map((h, i) => (
          <p key={i}>
            {date(h.created_at)} · {h.status} · {h.actor || "Guest or system"}
          </p>
        ))}
      </article>
    </div>
  );
}
function Settings({ data, run }: { data: Data; run: Run }) {
  const c = data.config!;
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        const f = form(e);
        const config = Object.fromEntries(
          Object.entries(c).map(([k, v]) => [
            k,
            typeof v === "boolean"
              ? f.has(k)
              : typeof v === "number"
                ? Number(f.get(k))
                : f.get(k),
          ]),
        );
        run({
          op: "settings",
          config,
          confirm: f.get("confirm"),
          paymentConfirm: f.get("paymentConfirm"),
        });
      }}
    >
      <strong>
        {data.live ? "UPI enabled" : "Real payment collection disabled"}
      </strong>
      {Object.entries(c).map(([k, v]) => (
        <label key={k}>
          {label(k)}
          {typeof v === "boolean" ? (
            <input name={k} type="checkbox" defaultChecked={v} />
          ) : (
            <input
              name={k}
              defaultValue={v}
              type={typeof v === "number" ? "number" : "text"}
            />
          )}
        </label>
      ))}
      <label>
        For UPI changes type CONFIRM UPI
        <input name="paymentConfirm" />
      </label>
      <label>
        Type SAVE SETTINGS to confirm
        <input required name="confirm" />
      </label>
      <p>
        Real UPI requires matching server settings and a confirmed business
        account. Never use test credentials in production.
      </p>
      <button>Save settings</button>
    </form>
  );
}
function TemplateForm({ data, run }: { data: Data; run: Run }) {
  const t = data.template!,
    p = findProduct(t.slug)!,
    v = data.versions.find((x) => x.published)!;
  return (
    <form
      className="panel"
      key={v.version}
      onSubmit={(e) => {
        const f = form(e);
        run({
          op: "template",
          id: t.id,
          name: f.get("name"),
          description: f.get("description"),
          categories: f.getAll("category"),
          preview: f.get("preview"),
          price: Math.round(Number(f.get("price")) * 100),
          days: Number(f.get("days")) || data.defaultDays,
          photos: Number(f.get("photos")),
          featured: f.has("featured"),
          published: f.has("published"),
          version: Number(f.get("version")) || undefined,
        });
      }}
    >
      <label>
        Title
        <input name="name" required defaultValue={t.name} />
      </label>
      <label>
        Description
        <textarea name="description" required defaultValue={t.description} />
      </label>
      <fieldset>
        <legend>Categories</legend>
        {occasions.map((s) => (
          <label key={s}>
            <input
              type="checkbox"
              name="category"
              value={s}
              defaultChecked={t.categories.includes(s)}
            />
            {s}
          </label>
        ))}
      </fieldset>
      <label>
        Approved artwork
        <select name="preview" defaultValue={t.preview || p.thumbnail}>
          {products.map((x) => (
            <option key={x.id} value={x.thumbnail}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Price in rupees
        <input
          type="number"
          required
          min=".01"
          step=".01"
          name="price"
          defaultValue={v.price_paise / 100}
        />
      </label>
      <label>
        Photo limit
        <input
          type="number"
          required
          min={1}
          max={p.maximumPhotos}
          name="photos"
          defaultValue={v.max_photos}
        />
      </label>
      <label>
        Days · blank uses {data.defaultDays}
        <input
          type="number"
          name="days"
          min="1"
          max="730"
          defaultValue={v.validity_days}
        />
      </label>
      <label>
        <input type="checkbox" name="published" defaultChecked={t.published} />{" "}
        Active
      </label>
      <label>
        <input type="checkbox" name="featured" defaultChecked={t.featured} />{" "}
        Feature on homepage
      </label>
      <label>
        Version
        <select name="version">
          <option value="">Save entered terms as needed</option>
          {data.versions.map((x) => (
            <option key={x.version} value={x.version}>
              Restore v{x.version} · {money(x.price_paise)} · {x.max_photos}{" "}
              photos · {x.validity_days} days
            </option>
          ))}
        </select>
      </label>
      <p>
        Commercial v{v.version} · renderer v{v.renderer_version}
      </p>
      <button>Save template</button>
    </form>
  );
}
function Coupon({ run }: { run: Run }) {
  return (
    <details>
      <summary>Add coupon</summary>
      <form
        className="panel"
        onSubmit={(e) => {
          const f = form(e);
          run({
            op: "coupon",
            code: f.get("code"),
            type: f.get("type"),
            amount: Math.round(
              Number(f.get("amount")) * (f.get("type") === "fixed" ? 100 : 1),
            ),
            minimum: Math.round(Number(f.get("min")) * 100),
            uses: Number(f.get("uses")),
            expires: new Date(String(f.get("expires"))).toISOString(),
            product: f.get("product"),
          });
        }}
      >
        <label>
          Code
          <input required name="code" maxLength={32} />
        </label>
        <label>
          Type
          <select name="type">
            <option value="percent">Percentage</option>
            <option value="fixed">Fixed rupees</option>
          </select>
        </label>
        <label>
          Discount
          <input required type="number" name="amount" min={1} />
        </label>
        <label>
          Minimum rupees
          <input required type="number" min="0" name="min" defaultValue={0} />
        </label>
        <label>
          Maximum uses
          <input required type="number" min="1" name="uses" />
        </label>
        <label>
          Expires in your timezone
          <input type="datetime-local" required name="expires" />
        </label>
        <label>
          Product
          <select name="product">
            <option value="">All gifts</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <button>Create coupon</button>
      </form>
    </details>
  );
}
