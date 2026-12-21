import { define } from "../model";
export default define(
  {
    id: "CWL006",
    slug: "scrapbook",
    name: "Memory Scrapbook",
    price: 199,
    validityDays: 90,
    maximumPhotos: 12,
    categories: ["Family", "Friendship", "Special Moments"],
    type: "Album",
    description: "Turn the pages of a hand-taped family album.",
    features: ["Swipe pages", "Polaroids", "Handwritten notes"],
    color: "#f3e6cc",
    ink: "#6c3726",
    legacy: ["home-is-you", "dear-mum"],
    templateVersion: 1,
  },
  {
    recipientName: "Maa",
    senderName: "Kabir",
    message: "Wherever we go, your laugh makes it feel like home.",
    letter: "Wherever we go, your laugh makes it feel like home.",
    photos: ["/photo5.webp", "/photo2.webp", "/photo1.webp"],
    photoCaptions: [
      "Sunday at home",
      "Us, five minutes after missing the train",
      "Make a wish",
    ],
  },
);
