import { define } from "../model";
export default define(
  {
    id: "CWL008",
    slug: "universe",
    name: "Our Little Universe",
    price: 249,
    validityDays: 90,
    maximumPhotos: 10,
    categories: ["Love", "Special Moments"],
    type: "Album",
    description: "Connect memory stars to draw your own constellation.",
    features: ["Memory stars", "Orbiting planets", "Constellations"],
    color: "#111830",
    ink: "#a2e7fa",
    legacy: ["the-big-adventure"],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message: "In every sky, I’d still find my way to you.",
    letter: "In every sky, I’d still find my way to you.",
    photos: ["/photo0.webp", "/photo3.webp", "/photo1.webp", "/photo2.webp"],
    photoCaptions: [
      "The last light on the shore",
      "A walk that lasted hours",
      "Make a wish",
      "Us, five minutes after missing the train",
    ],
  },
);
