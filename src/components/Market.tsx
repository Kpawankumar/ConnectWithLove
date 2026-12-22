"use client";
import { Input } from "./ui/input";
import Link from "next/link";
import Image from "next/image";
import { api, explain } from "@/lib/api";
import { useState, useEffect, useSyncExternalStore } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import { Heart, Play, SlidersHorizontal, Search } from "lucide-react";
import type { Card as Product } from "@/server/catalog";
import { occasions } from "@/config/site";
import { Sheet } from "./ui/sheet";
let favoriteSlugs: string[] = [];
const empty: string[] = [];
let loading: Promise<void> | undefined;
function listen(fn: () => void) {
  window.addEventListener("favorites", fn);
  return () => window.removeEventListener("favorites", fn);
}
function useSaved() {
  return useSyncExternalStore(
    listen,
    () => favoriteSlugs,
    () => empty,
  );
}
export function updateSaved(slugs: string[]) {
  favoriteSlugs = slugs;
  window.dispatchEvent(new Event("favorites"));
}
function fetchSaved() {
  return (loading ??= (async () => {
    const { slugs } = await api<{ slugs: string[] }>("favorites");
    updateSaved([...slugs]);
    const legacy =
      localStorage.getItem("cwl-favorites")?.split(",").filter(Boolean) || [];
    if (!legacy.length) return;
    for (const value of legacy) {
      const p = (await import("@/data/products")).findProduct(value);
      if (p && !slugs.includes(p.slug)) {
        await api("favorite", { slug: p.slug, active: true });
        slugs.push(p.slug);
      }
    }
    localStorage.removeItem("cwl-favorites");
    updateSaved([...slugs]);
  })().finally(() => {
    loading = undefined;
  }));
}
function Favorite({ slug }: { slug: string }) {
  useEffect(() => {
    if (!loading) void fetchSaved().catch(() => undefined);
  }, []);
  const saved = useSaved(),
    active = saved.includes(slug);
  return (
    <button
      aria-label={active ? "Remove from wishlist" : "Save to wishlist"}
      aria-pressed={active}
      className="favorite"
      onClick={async () => {
        try {
          await loading;
          const result = await api<{ slugs: string[] }>("favorite", {
            slug,
            active: !active,
          });
          updateSaved(result.slugs);
        } catch (e) {
          window.alert(explain(e));
        }
      }}
    >
      <Heart size={20} fill={active ? "currentColor" : "none"} />
    </button>
  );
}
export function Artwork({
  p,
  href = "/templates/" + p.slug,
}: {
  p: Product;
  href?: string;
}) {
  return (
    <div className="art" style={{ backgroundColor: p.color }}>
      <Link prefetch={false} href={href}>
        <Image
          sizes="(max-width: 720px) 92vw, (max-width: 1000px) 46vw, 420px"
          src={p.thumbnail}
          width={600}
          height={520}
          alt={p.name}
        />
      </Link>
      <Favorite slug={p.slug} />
    </div>
  );
}
export function Grid({ items }: { items: Product[] }) {
  return (
    <div className="grid3">
      {items.map((p) => (
        <article key={p.slug}>
          <Artwork p={p} />
          <div className="info">
            <small>
              {p.category} · {p.type}
            </small>
            <h3>
              <Link prefetch={false} href={"/templates/" + p.slug}>
                {p.name}
              </Link>{" "}
              <strong>₹{p.price}</strong>
            </h3>
            <p>{p.description}</p>
            <div className="row">
              <Link prefetch={false} className="btn outline" href={p.preview}>
                <Play size={14} />
                Live Demo
              </Link>
              <Link
                prefetch={false}
                className="btn"
                href={"/customize/" + p.slug}
              >
                Customize
              </Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
export function Market({
  category,
  wishlist = false,
  items,
}: {
  category?: string;
  wishlist?: boolean;
  items: Product[];
}) {
  const [failure, warn] = useState("");
  useEffect(() => {
    void fetchSaved().catch((e) => warn(explain(e)));
  }, []);
  const params = useSearchParams(),
    path = usePathname(),
    saved = useSaved();
  const [search, setSearch] = useState(params.get("q") || "");
  const get = (k: string) => params.get(k) || "";
  function update(k?: string, v?: string) {
    if (!k || k === "q") setSearch(v || "");
    const query = new URLSearchParams(k ? window.location.search : "");
    if (k) {
      if (v) query.set(k, v);
      else query.delete(k);
    }
    window.history.replaceState(
      null,
      "",
      path + (query.size ? "?" + query : ""),
    );
  }
  const results = items.filter(
    (p) =>
      (!wishlist || saved.includes(p.slug)) &&
      (!category || p.categories.includes(category)) &&
      (!get("occasion") || p.categories.includes(get("occasion"))) &&
      (!get("price") || p.price <= Number(get("price"))) &&
      (!get("type") || p.type === get("type")) &&
      (p.name + " " + p.description)
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  if (get("sort"))
    results.sort((a, b) =>
      get("sort") === "Newest"
        ? b.id.localeCompare(a.id)
        : get("sort") === "Price: low to high"
          ? a.price - b.price
          : b.price - a.price,
    );
  function select(k: string, title: string, options: string[]) {
    return (
      <select
        aria-label={title}
        value={get(k)}
        onChange={(e) => update(k, e.target.value)}
      >
        <option value="">{title}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {k === "price" ? "Up to ₹" : ""}
            {o}
          </option>
        ))}
      </select>
    );
  }
  const filters = (
    <>
      {!category && select("occasion", "All occasions", occasions)}
      {select(
        "price",
        "Any price",
        Array.from(new Set(items.map((p) => p.price)))
          .sort((a, b) => a - b)
          .map(String),
      )}
      {select(
        "type",
        "Gift type",
        Array.from(new Set(items.map((p) => p.type))),
      )}
      {select("sort", "Sort by", [
        "Newest",
        "Price: low to high",
        "Price: high to low",
      ])}
      <button className="pink" onClick={() => update()}>
        Clear filters
      </button>
    </>
  );
  return (
    <>
      {failure && <p role="alert">{failure}</p>}
      <div className="filters">
        <label>
          <Search size={19} />
          <Input
            type="search"
            aria-label="Search gifts"
            placeholder="Search gifts"
            value={search}
            onChange={(e) => update("q", e.target.value)}
          />
        </label>
        <div>{filters}</div>
        <Sheet
          title="Filters"
          className="filterBtn"
          trigger={
            <>
              <SlidersHorizontal size={18} /> Filters
            </>
          }
        >
          <div className="stack">
            {filters}
            <button className="btn" data-close>
              Show {results.length} gifts
            </button>
          </div>
        </Sheet>
      </div>
      {results.length ? (
        <Grid items={results} />
      ) : (
        <div className="empty">
          {wishlist && !saved.length ? (
            <>
              <p>
                Save gifts with the heart button to find them here on this
                browser.
              </p>
              <Link prefetch={false} className="btn" href="/templates">
                Explore Gifts
              </Link>
            </>
          ) : (
            <>
              <p>No gifts match your search.</p>
              <button className="btn" onClick={() => update()}>
                Clear filters
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
