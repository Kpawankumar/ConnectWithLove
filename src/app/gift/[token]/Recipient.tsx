"use client";
import { useState, useEffect, useCallback } from "react";
import Engine from "@/templates/Engine";
import type { GiftData } from "@/templates/model";
import { api, ApiError, explain } from "@/lib/api";
export default function Recipient({ token }: { token: string }) {
  const [data, set] = useState<GiftData>(),
    [notice, show] = useState("Opening your gift…"),
    [locked, lock] = useState(false);
  const load = useCallback(
    async (password?: string) => {
      try {
        const result = await api<{ data: GiftData }>("gift", {
          token,
          password,
        });
        set(result.data);
      } catch (e) {
        set(undefined);
        show(explain(e));
        lock(e instanceof ApiError && e.status === 401);
      }
    },
    [token],
  );
  useEffect(() => {
    const first = setTimeout(() => load(), 0);
    const refresh = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, 60000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);
  return data ? (
    <Engine data={data} mode="published" />
  ) : (
    <section className="wrap narrow center stack">
      <h1>A gift for you</h1>
      <p role="status">{notice}</p>
      {locked && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void load(String(new FormData(e.currentTarget).get("pass")));
          }}
        >
          <label>
            Gift password
            <input type="password" required name="pass" />
          </label>
          <button className="btn">Open gift</button>
        </form>
      )}
    </section>
  );
}
