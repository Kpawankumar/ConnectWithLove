import { define } from "../model";
export default define(
  {
    id: "CWL001",
    slug: "secret-letter",
    name: "Secret Love Letter",
    price: 49,
    validityDays: 7,
    maximumPhotos: 2,
    categories: ["Love", "Anniversary"],
    type: "Letter",
    description:
      "Break a wax seal to uncover a handwritten note and a sunset memory.",
    features: ["Wax seal", "Handwriting", "Photo reveal"],
    color: "#fff0df",
    ink: "#93243b",
    legacy: ["a-letter-for-you", "little-valentine"],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message:
      "That evening by the sea, you reached for my hand. Bas, wahi pal. I knew I was home.",
    letter:
      "That evening by the sea, you reached for my hand. Bas, wahi pal. I knew I was home.",
    photos: ["/photo0.webp", "/photo3.webp"],
    photoCaptions: ["The last light on the shore", "A walk that lasted hours"],
  },
);
