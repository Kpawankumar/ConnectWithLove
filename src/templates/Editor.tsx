"use client";
import { useEffect, useState, useRef } from "react";
import { findProduct, schemas } from "@/data/products";
import Engine from "./Engine";
import type { GiftData } from "./model";
export default function Editor({ slug }: { slug: string }) {
  const p = findProduct(slug)!,
    d = p.demo;
  const [preview, set] = useState<GiftData>(),
    [error, warn] = useState("");
  const urls = useRef<string[]>([]);
  useEffect(() => {
    const list = urls.current;
    return () => list.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  const wedding = slug === "wedding";
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (key: string) => String(f.get(key) || "").trim();
    const lines = (key: string) =>
      text(key)
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
    const files = (f.getAll("photos") as File[]).filter((file) => file.size);
    if (!text("name")) return warn("Please enter a name.");
    if (!text("sender") || !text("message"))
      return warn("Add both names and a message.");
    if (
      files.length > p.maximumPhotos ||
      files.some(
        (file) =>
          !["image/jpeg", "image/png", "image/webp"].includes(file.type),
      )
    )
      return warn(
        "Choose up to " + p.maximumPhotos + " JPG, PNG or WebP images.",
      );
    urls.current.splice(0).forEach((u) => URL.revokeObjectURL(u));
    urls.current.push(...files.map((file) => URL.createObjectURL(file)));
    const sample = !files.length && f.has("samples");
    const result = schemas[p.id].safeParse({
      ...p.defaults,
      recipientName: text("name"),
      senderName: text("sender"),
      message: text("message"),
      letter: text("message"),
      photos: sample ? d.photos : urls.current.slice(),
      photoCaptions:
        sample && !text("captions") ? d.photoCaptions : lines("captions"),
      specialDate: text("date") || undefined,
      venue: text("venue"),
      mapLink: text("map") || undefined,
      reasons: lines("reasons"),
      timelineEvents: lines("events").map((line) => {
        const [date, title, note = ""] = line.split("|").map((s) => s.trim());
        return { date, title, note };
      }),
      questions: lines("questions").map((line) => {
        const [prompt, correct, other] = line.split("|").map((s) => s.trim());
        return { prompt, options: [other, correct], answer: 1 };
      }),
    });
    if (!result.success)
      return warn(
        "Check your entries and line formats. " +
          result.error.issues[0].message,
      );
    warn("");
    set(result.data);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  return (
    <>
      <div hidden={!!preview}>
        <section className="wrap narrow stack">
          <small>Local preview · {p.id}</small>
          <h1>Customize {p.name}</h1>
          <p>
            Photos and text stay on this device. Edit as often as you like
            before leaving the page.
          </p>
          <form className="stack" noValidate onSubmit={submit}>
            <label>
              {wedding ? "Bride’s name" : "Recipient’s name"}
              <input
                name="name"
                maxLength={120}
                placeholder={d.recipientName}
              />
            </label>
            <label>
              {wedding ? "Groom’s name" : "Sender’s name"}
              <input
                name="sender"
                maxLength={120}
                defaultValue={d.senderName}
              />
            </label>
            <label>
              Your message
              <textarea
                name="message"
                rows={4}
                maxLength={5000}
                defaultValue={d.message}
              />
            </label>
            {d.specialDate && (
              <label>
                {wedding
                  ? "Wedding"
                  : slug === "love-story"
                    ? "First day together"
                    : "Birthday"}{" "}
                date (India time)
                <input name="date" type="date" defaultValue={d.specialDate} />
              </label>
            )}
            {!!d.timelineEvents.length && (
              <label>
                {wedding ? "Ceremonies" : "Milestones"} · one per line, time or
                date | title | note
                <textarea
                  name="events"
                  rows={6}
                  defaultValue={d.timelineEvents
                    .map((e) => [e.date, e.title, e.note].join(" | "))
                    .join("\n")}
                />
              </label>
            )}
            {wedding && (
              <>
                <label>
                  Venue
                  <input name="venue" defaultValue={d.venue} />
                </label>
                <label>
                  Map link (HTTPS)
                  <input name="map" defaultValue={d.mapLink} />
                </label>
              </>
            )}
            {!!d.reasons.length && (
              <label>
                {slug === "reasons"
                  ? "Reasons (up to 100)"
                  : "Hidden notes (up to 4)"}{" "}
                · one per line
                <textarea
                  rows={6}
                  name="reasons"
                  defaultValue={d.reasons.join("\n")}
                />
              </label>
            )}
            {!!d.questions.length && (
              <label>
                Quiz · one per line, question | correct answer | other answer
                <textarea
                  name="questions"
                  rows={5}
                  defaultValue={d.questions
                    .map((q) =>
                      [
                        q.prompt,
                        q.options[q.answer],
                        q.options[1 - q.answer],
                      ].join(" | "),
                    )
                    .join("\n")}
                />
              </label>
            )}
            <label>
              Photos · up to {p.maximumPhotos}
              <input
                name="photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
              />
            </label>
            <label className="flex items-center gap-2">
              <input
                style={{ width: 20, margin: 0 }}
                type="checkbox"
                name="samples"
                defaultChecked
              />
              Use sample photos if none selected
            </label>
            <label>
              Photo captions · one per line
              <textarea name="captions" />
            </label>
            <div className="pink" role="alert">
              {error}
            </div>
            <button className="btn">Preview gift</button>
          </form>
        </section>
      </div>
      {preview && (
        <Engine mode="editor" data={preview} edit={() => set(undefined)} />
      )}
    </>
  );
}
