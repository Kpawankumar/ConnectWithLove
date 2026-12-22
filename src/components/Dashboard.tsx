"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, explain } from "@/lib/api";
import Engine from "@/templates/Engine";
import type { GiftData } from "@/templates/model";
import { useRouter } from "next/navigation";
import { Market, updateSaved } from "./Market";
type Order = {
  reference: string;
  id: string;
  gift_id: string;
  name: string;
  status: string;
  total_paise: number;
  payment_status: string;
  expires_at: string;
  unlock_at?: string;
  access_token?: string;
  token?: string;
  revoked: boolean;
  disabled: boolean;
  expired: boolean;
};
type Account = {
  user: null | {
    display_name: string;
    email: string;
    guest: boolean;
    admin: boolean;
  };
  orders: Order[];
  drafts: { id: string; slug: string; name: string; recipient: string }[];
  replies: { guest: string; gift_id: string; reply: string }[];
  local: boolean;
};
const tabs = {
  "": "Overview",
  profile: "Profile",
  orders: "Orders",
  drafts: "Drafts",
  gifts: "Gifts",
  favorites: "Favorites",
};
const date = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export default function Dashboard({
  tab,
  access,
}: {
  tab: string;
  access?: string;
}) {
  const router = useRouter();
  const [account, load] = useState<Account>(),
    [notice, note] = useState(""),
    [preview, view] = useState<GiftData>(),
    [version, reload] = useState(0);
  useEffect(() => {
    const t = setTimeout(
      () =>
        api<Account>(access ? "order" : "account", { access })
          .then(load)
          .catch((e) => note(explain(e))),
      0,
    );
    return () => clearTimeout(t);
  }, [version, access]);
  async function run(op: string, body: unknown = {}) {
    note("");
    try {
      const result = await api<{ data: GiftData }>(op, body);
      if (op === "preview") return view(result.data);
      if (op === "logout") {
        updateSaved([]);
        router.replace("/");
        return;
      }
      note(op === "request" ? "Request received." : "Saved.");
      reload((v) => v + 1);
    } catch (e) {
      note(explain(e));
    }
  }
  if (!account)
    return (
      <section className="center" role="status">
        {notice || "Opening your account…"}
      </section>
    );
  if (preview)
    return <Engine data={preview} mode="editor" edit={() => view(undefined)} />;
  const { orders, drafts, replies, user, local } = account;
  const latest = orders.find((o) => o.token);
  const list = orders.filter(
    (o) => tab !== "gifts" || o.payment_status === "paid",
  );
  return (
    <section className="account-page">
      <small>
        {local ? "Local development · " : ""}
        {access
          ? "Private order access"
          : user?.guest
            ? "Guest session"
            : user?.email}
      </small>
      <h1>{access ? "Your order" : user?.display_name || "My account"}</h1>
      {!access && (
        <>
          <div className="row">
            {user?.admin && (
              <Link href="/admin" className="btn small">
                Open admin
              </Link>
            )}
            {user?.guest && (
              <Link className="btn small" href="/auth">
                Sign in or register
              </Link>
            )}
            <button onClick={() => run("logout")}>
              {user?.guest ? "End guest session" : "Sign out"}
            </button>
          </div>
          {user?.guest && (
            <p>
              Guest drafts are available in this browser for up to 14 days per
              session. Save any private order links before leaving or signing
              in.
            </p>
          )}
          <div className="tabs">
            {Object.entries(tabs).map(([path, label]) => (
              <Link
                key={path}
                href={path ? "/account/" + path : "/account"}
                aria-current={tab === path ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </div>
        </>
      )}
      <div className="pink" role="status">
        {notice}
      </div>
      {!tab && latest && (
        <div className="record stack" role="status">
          <strong>Your surprise is ready! · {latest.reference}</strong>
          <Link href={"/orders/" + latest.id}>
            Open delivery and download your card
          </Link>
        </div>
      )}
      {tab === "profile" &&
        (user?.guest ? (
          <p>Sign in to edit your profile.</p>
        ) : (
          <form
            className="record stack"
            onSubmit={(e) => {
              e.preventDefault();
              run("profile", Object.fromEntries(new FormData(e.currentTarget)));
            }}
          >
            <label>
              Display name
              <input
                required
                maxLength={80}
                defaultValue={user?.display_name}
                name="name"
              />
            </label>
            <button className="btn">Save profile</button>
          </form>
        ))}
      {tab === "favorites" && <Market wishlist />}
      {(!tab || tab === "drafts") && (
        <>
          <h2>Saved drafts</h2>
          {!drafts.length && (
            <p>
              Your saved gifts will appear here.{" "}
              <Link className="pink" href="/templates">
                Explore gifts
              </Link>
            </p>
          )}
          {drafts.map((d) => (
            <div className="record between" key={d.id}>
              <span>
                {d.name} {d.recipient && " · " + d.recipient}
              </span>
              <Link href={"/customize/" + d.slug + "?draft=" + d.id}>
                Resume
              </Link>
            </div>
          ))}
        </>
      )}
      {(!tab || tab === "gifts" || tab === "orders") && (
        <>
          <h2>{tab === "gifts" ? "Delivered gifts" : "Orders"}</h2>
          {!list.length && (
            <p>Nothing here yet. Your orders will appear after checkout.</p>
          )}
          {list.map((o) => (
            <div className="record stack" key={o.id}>
              <h3>
                {o.name} · ₹{o.total_paise / 100}
              </h3>
              <p>
                {o.expired
                  ? "Expired"
                  : o.disabled
                    ? "Disabled"
                    : o.revoked
                      ? "Link revoked"
                      : o.status}{" "}
                · {o.payment_status} ·{" "}
                {o.unlock_at && "Unlocks " + date(o.unlock_at) + " · "}
                {o.payment_status === "paid" &&
                  "Valid until " + date(o.expires_at)}
              </p>
              <Link href={"/orders/" + o.id}>
                {o.reference} · View order and delivery
              </Link>
              {o.status === "AWAITING_PAYMENT" && !o.expired && (
                <Link className="btn small" href={"/payment/" + o.id}>
                  Payment details
                </Link>
              )}
              {o.access_token && (
                <>
                  <p>
                    Save your private order link. Anyone with it can see this
                    order and its delivered link.
                  </p>
                  <Link href={"/order/" + o.access_token}>
                    {location.origin + "/order/" + o.access_token}
                  </Link>
                </>
              )}
              {access && (
                <Link href="/account/orders">My orders in this browser</Link>
              )}
              {o.token && (
                <>
                  <Link href={"/gift/" + o.token}>
                    {location.origin + "/gift/" + o.token}
                  </Link>
                  <button
                    onClick={async () => {
                      const qr = await import("qrcode");
                      const link = document.createElement("a");
                      link.download = "ConnectWithLove.png";
                      link.href = await qr.toDataURL(
                        location.origin + "/gift/" + o.token,
                        { width: 600 },
                      );
                      link.click();
                    }}
                  >
                    Download QR code
                  </button>
                </>
              )}
              {!access && (
                <>
                  <div className="row">
                    {o.gift_id && !o.expired && (
                      <button onClick={() => run("preview", { id: o.gift_id })}>
                        Preview gift
                      </button>
                    )}
                    {o.token && (
                      <button onClick={() => run("revoke", { id: o.gift_id })}>
                        Revoke link
                      </button>
                    )}
                    {(o.token || o.revoked) &&
                      !o.disabled &&
                      !o.expired &&
                      o.payment_status === "paid" && (
                        <button
                          onClick={() => run("regenerate", { id: o.gift_id })}
                        >
                          Regenerate link
                        </button>
                      )}
                  </div>
                  {replies
                    .filter((r) => r.gift_id === o.gift_id)
                    .map((r, i) => (
                      <p key={i}>
                        {r.guest} · {r.reply}
                      </p>
                    ))}
                  <details>
                    <summary>Request changes or deletion</summary>
                    <form
                      className="stack"
                      onSubmit={(e) => {
                        e.preventDefault();
                        run("request", {
                          id: o.id,
                          ...Object.fromEntries(new FormData(e.currentTarget)),
                        });
                      }}
                    >
                      <select aria-label="Request" name="kind">
                        <option value="change">Change request</option>
                        <option value="refund">Refund request</option>
                        <option value="deletion">Deletion request</option>
                      </select>
                      <label>
                        Details
                        <textarea required maxLength={2000} name="message" />
                      </label>
                      <button>Submit request</button>
                    </form>
                  </details>
                </>
              )}
            </div>
          ))}
        </>
      )}
    </section>
  );
}
