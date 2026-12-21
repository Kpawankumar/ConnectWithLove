import { define } from "../model";
export default define(
  {
    id: "CWL002",
    slug: "midnight-birthday",
    name: "Midnight Birthday",
    price: 99,
    validityDays: 30,
    maximumPhotos: 5,
    categories: ["Birthday"],
    type: "Celebration",
    description:
      "Count down to midnight with balloons and your favourite photos.",
    features: ["Live countdown", "Confetti", "Memory carousel"],
    color: "#201443",
    ink: "#ffcf84",
    legacy: ["birthday-reel"],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message:
      "Another trip around the sun, and another year of making the ordinary magical.",
    letter:
      "Another trip around the sun, and another year of making the ordinary magical.",
    photos: ["/photo1.webp", "/photo2.webp", "/photo0.webp"],
    photoCaptions: [
      "Make a wish",
      "Us, five minutes after missing the train",
      "The last light on the shore",
    ],
    specialDate: "2030-07-18",
  },
);
