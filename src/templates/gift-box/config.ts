import { define } from "../model";
export default define(
  {
    id: "CWL004",
    slug: "gift-box",
    name: "Open Your Gift",
    price: 99,
    validityDays: 30,
    maximumPhotos: 5,
    categories: ["Special Moments", "Birthday", "Family"],
    type: "Celebration",
    description: "Untie a ribbon to find a stack of little surprises.",
    features: ["Ribbon pull", "Gift box", "Hidden notes"],
    color: "#e0f4ec",
    ink: "#125949",
    legacy: ["you-did-it"],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message: "I saw the late nights behind this moment. So proud of you!",
    letter: "I saw the late nights behind this moment. So proud of you!",
    photos: ["/photo2.webp", "/photo1.webp", "/photo5.webp"],
    photoCaptions: [
      "Us, five minutes after missing the train",
      "Make a wish",
      "Sunday at home",
    ],
  },
);
