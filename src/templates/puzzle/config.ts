import { define } from "../model";
export default define(
  {
    id: "CWL011",
    slug: "puzzle",
    name: "Puzzle of Memories",
    price: 149,
    validityDays: 30,
    maximumPhotos: 5,
    categories: ["Special Moments", "Friendship", "Love"],
    type: "Game",
    description: "Put a favourite picture back together to unlock a secret.",
    features: ["Photo tiles", "Hints", "Secret message"],
    color: "#e2eaff",
    ink: "#243e94",
    legacy: [],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message: "Every piece of this day is still so clear to me.",
    letter: "Every piece of this day is still so clear to me.",
    photos: ["/photo0.webp", "/photo2.webp", "/photo3.webp"],
    photoCaptions: [
      "The last light on the shore",
      "Us, five minutes after missing the train",
      "A walk that lasted hours",
    ],
  },
);
