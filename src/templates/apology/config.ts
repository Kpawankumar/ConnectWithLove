import { define } from "../model";
export default define(
  {
    id: "CWL013",
    slug: "apology",
    name: "Please Forgive Me",
    price: 79,
    validityDays: 30,
    maximumPhotos: 3,
    categories: ["Apology"],
    type: "Letter",
    description: "A gentle apology with room to respond at your own pace.",
    features: ["Illustration", "Personal apology", "Optional response"],
    color: "#e5f2eb",
    ink: "#315e51",
    legacy: ["a-fresh-start"],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message:
      "I’m sorry I didn’t listen. You deserved my full attention. I’ll give you the space you need.",
    letter:
      "I’m sorry I didn’t listen. You deserved my full attention. I’ll give you the space you need.",
    photos: ["/photo3.webp"],
    photoCaptions: ["A walk that lasted hours"],
  },
);
