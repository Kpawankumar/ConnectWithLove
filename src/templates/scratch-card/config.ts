import { define } from "../model";
export default define(
  {
    id: "CWL010",
    slug: "scratch-card",
    name: "Scratch My Heart",
    price: 99,
    validityDays: 30,
    maximumPhotos: 4,
    categories: ["Love", "Special Moments"],
    type: "Card",
    description:
      "Scratch away silver foil for little notes and surprise pictures.",
    features: ["Scratch surface", "Hidden notes", "Photo reveal"],
    color: "#fff3ce",
    ink: "#9c341d",
    legacy: [],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message: "You’ve won a date with me. Chai and a long walk?",
    letter: "You’ve won a date with me. Chai and a long walk?",
    photos: ["/photo3.webp", "/photo0.webp"],
    photoCaptions: ["A walk that lasted hours", "The last light on the shore"],
    reasons: ["You make my day.", "You’re my favourite adventure."],
  },
);
