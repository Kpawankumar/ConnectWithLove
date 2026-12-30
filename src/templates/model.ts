import { z } from "zod";
const base = z.object({
  templateId: z.string(),
  templateVersion: z.number().int(),
  recipientName: z.string().trim().min(1).max(120),
  senderName: z.string().trim().min(1).max(120),
  occasion: z.string(),
  specialDate: z.iso.date().optional(),
  message: z.string().trim().min(1).max(5000),
  letter: z.string().optional(),
  photos: z.array(z.string()).default([]),
  photoCaptions: z.array(z.string()).default([]),
  songs: z
    .array(
      z.object({
        src: z.string(),
        title: z.string().max(120),
        note: z.string().max(240),
      }),
    )
    .max(3)
    .optional(),
  songHeading: z.string().max(80).optional(),
  music: z.array(z.string()).optional(),
  voiceMessage: z.string().optional(),
  timelineEvents: z
    .array(
      z.object({
        date: z.string().min(1),
        title: z.string().min(1),
        note: z.string(),
      }),
    )
    .default([]),
  reasons: z.array(z.string().trim().min(1)).max(100).default([]),
  questions: z
    .array(
      z
        .object({
          prompt: z.string().min(1),
          options: z.array(z.string().min(1)).min(2),
          answer: z.number().int().nonnegative(),
        })
        .refine((q) => q.answer < q.options.length),
    )
    .default([]),
  relationship: z.string().max(120).optional(),
  font: z.enum(["original", "serif", "hand"]).optional(),
  animations: z.boolean().optional(),
  showCountdown: z.boolean().optional(),
  showHints: z.boolean().optional(),
  acceptRsvp: z.boolean().optional(),
  theme: z.string().default("original"),
  customColors: z
    .object({ background: z.string(), ink: z.string() })
    .optional(),
  language: z.string().default("en-IN"),
  expiresAt: z.iso.datetime({ offset: true }).optional(),
  venue: z.string().optional(),
  mapLink: z.url({ protocol: /^https$/ }).optional(),
});
export type GiftData = z.output<typeof base>;
export type Mode = "demo" | "editor" | "published" | "gallery";
export type Props = { data: GiftData; mode: Mode };
type Metadata = {
  id: string;
  slug: string;
  name: string;
  price: number;
  validityDays: number;
  maximumPhotos: number;
  categories: string[];
  type: string;
  description: string;
  features: string[];
  color: string;
  ink: string;
  legacy: string[];
  templateVersion: number;
};
export function define(meta: Metadata, sample: Partial<GiftData>) {
  const defaults = {
    templateId: meta.id,
    templateVersion: meta.templateVersion,
    occasion: meta.categories[0],
    language: "en-IN",
    theme: "original",
  };
  const schema = base
    .extend({
      templateId: z.literal(meta.id),
      templateVersion: z.literal(meta.templateVersion),
      photos: z.array(z.string()).max(meta.maximumPhotos).default([]),
    })
    .superRefine((data, ctx) => {
      if (sample.specialDate && !data.specialDate)
        ctx.addIssue({ code: "custom", message: "Select a date." });
      if (sample.questions && !data.questions.length)
        ctx.addIssue({ code: "custom", message: "Add a quiz question." });
      if (sample.timelineEvents && !data.timelineEvents.length)
        ctx.addIssue({
          code: "custom",
          message: "Add a milestone or ceremony.",
        });
      if (sample.reasons && !data.reasons.length)
        ctx.addIssue({ code: "custom", message: "Add a note." });
      if (sample.venue && !data.venue?.trim())
        ctx.addIssue({ code: "custom", message: "Enter the venue." });
      if (
        meta.slug === "scratch-card" &&
        data.reasons.length > meta.maximumPhotos
      )
        ctx.addIssue({ code: "custom", message: "Use up to four notes." });
    });
  const demo = schema.parse({ ...defaults, ...sample });
  return {
    ...meta,
    defaults,
    schema,
    demo,
    category: meta.categories[0],
    thumbnail: "/previews/" + meta.slug + ".webp",
    preview: "/demo/" + meta.slug,
    deliveryType: "Gift link and QR code",
    musicSupport: true,
    active: true,
    tags: [...meta.categories, meta.type],
    message: demo.message,
  };
}
