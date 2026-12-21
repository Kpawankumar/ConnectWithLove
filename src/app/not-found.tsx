import Link from "next/link";
export default function Missing() {
  return (
    <section className="center">
      <h1>404 · Page not found</h1>
      <Link href="/templates" className="btn">
        Explore Gifts
      </Link>
    </section>
  );
}
