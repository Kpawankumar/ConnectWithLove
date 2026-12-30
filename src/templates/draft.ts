import { z } from "zod";
import { schemas, type Product } from "@/data/products";
export const presets = ["Evening walk", "Monsoon", "Marigolds"];
const track = z.union([z.enum(["0", "1", "2"]), z.uuid()]);
export const audioBytes = 8 * 1024 * 1024;
const short = z.string().max(120);
export const draftSchema = z.object({
  name: short,
  sender: short,
  occasion: short,
  date: short,
  relationship: short,
  language: z.enum(["en-IN", "hi-IN", "hi-Latn"]),
  greeting: z.string().max(200),
  message: z.string().max(5000),
  letter: z.string().max(5000),
  closing: z.string().max(300),
  events: z.string().max(10000),
  reasons: z.string().max(20000),
  questions: z.string().max(5000),
  venue: z.string().max(300),
  map: z.string().max(2048),
  theme: z.enum(["original", "dusk", "rose"]),
  font: z.enum(["original", "serif", "hand"]),
  music: track,
  songHeading: z.string().max(80).default("Songs that remind me of you"),
  tracks: z
    .array(
      z.object({
        id: track,
        title: short,
        note: z.string().max(240),
        dedicate: z.boolean(),
      }),
    )
    .max(3)
    .default([]),
  animations: z.boolean(),
  showCountdown: z.boolean().default(true),
  showHints: z.boolean().default(false),
  acceptRsvp: z.boolean().default(true),
  samples: z.boolean(),
  photos: z
    .array(z.object({ id: z.uuid(), caption: z.string().max(300) }))
    .max(20),
  protect: z.boolean(),
  unlock: short,
  step: z.number().int().min(0).max(5),
});
export type Draft = z.infer<typeof draftSchema>;
export function initial(p: Product): Draft {
  const d = p.demo;
  return {
    name: "",
    sender: d.senderName,
    occasion: d.occasion,
    date: d.specialDate || "",
    relationship: "",
    language: "en-IN",
    greeting: "",
    message: d.message,
    letter: "",
    closing: "",
    events: d.timelineEvents
      .map((e) => [e.date, e.title, e.note].join(" | "))
      .join("\n"),
    questions: d.questions
      .map((q) =>
        [q.prompt, q.options[q.answer], q.options[1 - q.answer]].join(" | "),
      )
      .join("\n"),
    reasons: d.reasons.join("\n"),
    venue: d.venue || "",
    map: d.mapLink || "",
    theme: "original",
    font: "original",
    music: "0",
    tracks: [],
    songHeading: "Songs that remind me of you",
    animations: true,
    showCountdown: true,
    showHints: false,
    acceptRsvp: true,
    samples: true,
    photos: [],
    protect: false,
    unlock: "",
    step: 0,
  };
}
export function compose(p: Product, f: Draft) {
  const lines = (s: string) =>
    s
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  const sample = f.samples && !f.photos.length;
  const photos = sample
    ? p.demo.photos.slice(0, p.maximumPhotos)
    : f.photos.map((item) => item.id);
  const message = [f.greeting, f.message, f.letter, f.closing]
    .map((s) => s.trim())
    .filter(Boolean)
    .join("\n\n");
  return schemas[p.id].safeParse({
    ...p.defaults,
    recipientName: f.name,
    senderName: f.sender,
    occasion: f.occasion,
    relationship: f.relationship,
    language: f.language,
    message,
    letter: message,
    photos,
    photoCaptions: sample
      ? p.demo.photoCaptions.slice(0, p.maximumPhotos)
      : f.photos.map((t) => t.caption),
    specialDate: f.date || undefined,
    venue: f.venue,
    mapLink: f.map || undefined,
    timelineEvents: lines(f.events).map((l) => {
      const [date, title, note = ""] = l.split("|").map((x) => x.trim());
      return { date, title, note };
    }),
    reasons: lines(f.reasons),
    questions: lines(f.questions).map((l) => {
      const [prompt, right, other] = l.split("|").map((x) => x.trim());
      return { prompt, options: [other, right], answer: 1 };
    }),
    ...(p.slug.startsWith("new-year")
      ? {
          songHeading: f.songHeading,
          songs: f.tracks
            .filter((t) => t.dedicate)
            .map((t) => ({
              title: t.title.trim() || "Our song",
              note: t.note.trim(),
              src: trackSource(t.id),
            })),
        }
      : {}),
    music:
      f.music.length > 1
        ? [f.music]
        : Array.from(
            { length: Math.max(1, photos.length) },
            (_, i) => "/audio/" + ((i + Number(f.music)) % 3) + ".mp3",
          ),
    theme: f.theme,
    font: f.font,
    animations: f.animations,
    showCountdown: f.showCountdown,
    showHints: f.showHints,
    acceptRsvp: f.acceptRsvp,
  });
}
export function trackSource(id: string) {
  return id.length === 1 ? "/audio/" + id + ".mp3" : id;
}
export function validTracks(f: Draft, audio: string[], slug: string) {
  const ids = f.tracks.map((t) => t.id);
  return (
    (!ids.length || slug.startsWith("new-year")) &&
    new Set(ids).size === ids.length &&
    ids.every((id) => id.length === 1 || audio.includes(id)) &&
    (f.music.length === 1 || ids.includes(f.music))
  );
}
export function validate(p: Product, f: Draft, step: number) {
  if (step === 0) {
    if (!f.name.trim()) return "Please enter a name.";
    if (!f.sender.trim()) return "Enter a sender name.";
    if (!p.categories.includes(f.occasion)) return "Choose an occasion.";
    if (p.demo.specialDate && !z.iso.date().safeParse(f.date).success)
      return "Select a date.";
  }
  if (step === 1) {
    if (!f.message.trim()) return "Write a personal message.";
    const parsed = compose(p, f);
    if (!parsed.success)
      return (
        "Check the message and template fields. " +
        parsed.error.issues[0].message
      );
  }
  if (step === 2) {
    if (f.photos.length > p.maximumPhotos) return "Remove extra photos.";
    if (p.slug === "puzzle" && !f.samples && !f.photos.length)
      return "Choose a puzzle photo or enable sample photos.";
  }
  if (
    step === 4 &&
    f.unlock &&
    (!z.iso.datetime({ local: true }).safeParse(f.unlock).success ||
      !Number.isFinite(Date.parse(f.unlock + "+05:30")))
  )
    return "Choose a valid unlock time.";
}
