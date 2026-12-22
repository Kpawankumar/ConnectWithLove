"use client";
import { useState } from "react";
import Link from "next/link";
import { api, explain } from "@/lib/api";
export default function Track() {
  const [error, warn] = useState("");
  return (
    <form
      className="wrap record authbox stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const value = String(new FormData(e.currentTarget).get("order")).trim();
        const token = value.match(/(?:^|\/order\/)([\w-]{43})$/)?.[1];
        try {
          const { id } = await api<{ id: string }>(
            "details",
            token ? { access: token } : { reference: value },
          );
          location.assign(token ? "/order/" + token : "/orders/" + id);
        } catch (err) {
          warn(explain(err));
        }
      }}
    >
      <h1>Track your order</h1>
      <p>
        Use your order reference in the original browser or after signing in.
        Guests can also paste their private order link.
      </p>
      <label>
        Order reference or guest link
        <input name="order" required maxLength={500} />
      </label>
      <button className="btn">Find order</button>
      <span role="alert">{error}</span>
      <Link href="/account/orders">My orders</Link>
    </form>
  );
}
