import { define } from "../model";
export default define(
  {
    id: "CWL003",
    slug: "birthday-cake",
    name: "Virtual Birthday Cake",
    price: 149,
    validityDays: 30,
    maximumPhotos: 6,
    categories: ["Birthday", "Family"],
    type: "Celebration",
    description: "Turn on the lights, make a wish and cut a pink layer cake.",
    features: ["Room lights", "Candles", "Cake cutting", "Birthday letter"],
    color: "#361934",
    ink: "#ffd4a7",
    legacy: ["make-a-wish"],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message:
      "Cake ka pehla slice tumhara. May all the little things you’re wishing for find you this year.",
    letter:
      "Cake ka pehla slice tumhara. May all the little things you’re wishing for find you this year.",
    photos: ["/photo1.webp", "/photo2.webp", "/photo5.webp"],
    photoCaptions: [
      "Make a wish",
      "Us, five minutes after missing the train",
      "Sunday at home",
    ],
  },
);
