import { occasions, slugify, site } from "@/config/site";
type Tier = Exclude<keyof typeof site.pricing, "Custom">;
type Type = "Letter" | "Album" | "Card";
export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  price: number;
  features: string[];
  thumbnail: string;
  preview: string;
  maximumPhotos: number;
  musicSupport: boolean;
  validityDays: number;
  deliveryType: string;
  templateVersion: number;
  active: boolean;
  type: Type;
  message: string;
  color: string;
};
const records: [string, number, Tier, Type, number, string, string, string][] =
  [
    [
      "A Letter for You",
      2,
      "Essential",
      "Letter",
      0,
      "#ffe0e5",
      "A sealed love note with a sunset snapshot and a song.",
      "I still smile when I think of that sunset. My favourite part was standing next to you.",
    ],
    [
      "Make a Wish",
      0,
      "Mini",
      "Card",
      1,
      "#ffead8",
      "Tap the cake to reveal a birthday wish.",
      "One more trip around the sun. I hope you get the wish you never say out loud.",
    ],
    [
      "Our Golden Days",
      1,
      "Premium",
      "Album",
      3,
      "#fff0cd",
      "A keepsake album for another year together.",
      "Another year of reaching for your hand. I’d choose you all over again.",
    ],
    [
      "Partners in Crime",
      3,
      "Essential",
      "Album",
      2,
      "#eae2ff",
      "A scrapbook of inside jokes and beach days.",
      "No one else could make a missed train that funny.",
    ],
    [
      "A Fresh Start",
      4,
      "Mini",
      "Letter",
      3,
      "#eee6ff",
      "A quiet space for a sincere apology.",
      "I’m sorry I didn’t listen. When you’re ready, I’d love to hear you out.",
    ],
    [
      "Wedding Diary",
      5,
      "Deluxe",
      "Album",
      4,
      "#ffdad2",
      "Relive the vows and all the in-between moments.",
      "Of all the faces in the crowd I only saw yours.",
    ],
    [
      "Home Is You",
      6,
      "Premium",
      "Album",
      5,
      "#e2f3df",
      "Gather family memories into a thank-you album.",
      "Wherever we go, your laugh makes it feel like home.",
    ],
    [
      "You Did It",
      7,
      "Mini",
      "Card",
      2,
      "#dff4ff",
      "Celebrate a graduation, new job or first big win.",
      "I saw the late nights behind this moment. So proud of you!",
    ],
    [
      "Birthday Reel",
      0,
      "Deluxe",
      "Album",
      1,
      "#fadff7",
      "A birthday photo collection set to music.",
      "Here’s to more midnight cake and dancing in the kitchen.",
    ],
    [
      "Still Us",
      1,
      "Essential",
      "Letter",
      0,
      "#ffdfd2",
      "An anniversary letter to the person you chose.",
      "My favourite part of every day is coming home to you.",
    ],
    [
      "Little Valentine",
      2,
      "Mini",
      "Card",
      3,
      "#ffe5ef",
      "A pocket-sized Valentine with a hidden message.",
      "One small reminder that you make my days brighter.",
    ],
    [
      "Across the Miles",
      3,
      "Premium",
      "Letter",
      2,
      "#def3ef",
      "Send a musical letter to a long-distance friend.",
      "A whole ocean apart and you’re still my first call.",
    ],
    [
      "Just Married",
      5,
      "Essential",
      "Card",
      4,
      "#ffeecb",
      "A musical wedding blessing for the newlyweds.",
      "May the life you build together be full of laughter.",
    ],
    [
      "Dear Mum",
      6,
      "Mini",
      "Letter",
      5,
      "#fff1dd",
      "A handwritten-style thank-you note for Mum.",
      "Thank you for always saving me the last piece.",
    ],
    [
      "The Big Adventure",
      7,
      "Deluxe",
      "Album",
      3,
      "#e3ecff",
      "A photo journal of a trip worth remembering.",
      "I’d take every wrong turn again if it led us here.",
    ],
  ];
export const products: Product[] = records
  .map(([name, index, tier, type, photo, color, description, message], i) => {
    const slug = slugify(name),
      category = occasions[index],
      musicSupport = tier !== "Mini";
    return {
      id: i + 1,
      slug,
      name,
      category,
      tags: [category, type, tier],
      type,
      price: site.pricing[tier],
      features: [
        "Personal message",
        type === "Album" ? "Photo slideshow" : "Tap to reveal",
        ...(musicSupport ? ["Music player"] : []),
      ],
      thumbnail: "/photo" + photo + ".webp",
      preview: "/demo/" + slug,
      maximumPhotos:
        type === "Album"
          ? { Mini: 1, Essential: 3, Premium: 6, Deluxe: 10 }[tier]
          : 1,
      musicSupport,
      validityDays: 30,
      deliveryType: "Gift link and QR code",
      templateVersion: 1,
      active: true,
      description,
      message,
      color,
    };
  })
  .filter((p) => p.active);
