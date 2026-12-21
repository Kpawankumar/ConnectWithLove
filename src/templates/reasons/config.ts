import { define } from "../model";
export default define(
  {
    id: "CWL007",
    slug: "reasons",
    name: "Reasons I Love You",
    price: 149,
    validityDays: 30,
    maximumPhotos: 5,
    categories: ["Love", "Anniversary"],
    type: "Card",
    description: "Draw a new reason from a personal deck of up to 100 cards.",
    features: ["Secret cards", "Random draw", "Progress"],
    color: "#ffe1ed",
    ink: "#ab1f53",
    legacy: [],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message: "The best part is that I’ll find another reason tomorrow.",
    letter: "The best part is that I’ll find another reason tomorrow.",
    photos: ["/photo0.webp", "/photo3.webp"],
    photoCaptions: ["The last light on the shore", "A walk that lasted hours"],
    reasons: [
      "You save the crispiest samosa for me.",
      "That ridiculous dance when the kettle boils.",
      "You make the long way home feel too short.",
      "How you always ask, “Khana khaya?”",
      "You know when to just sit beside me.",
    ],
  },
);
