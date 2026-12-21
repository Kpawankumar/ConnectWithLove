import { define } from "../model";
export default define(
  {
    id: "CWL012",
    slug: "friendship",
    name: "Best Friend Forever",
    price: 99,
    validityDays: 30,
    maximumPhotos: 8,
    categories: ["Friendship"],
    type: "Game",
    description:
      "Relive the jokes, take a quiz and earn a friendship certificate.",
    features: ["Inside jokes", "Quiz", "Certificate"],
    color: "#fff080",
    ink: "#332783",
    legacy: ["partners-in-crime"],
    templateVersion: 1,
  },
  {
    recipientName: "Tara",
    senderName: "Isha",
    message:
      "Tere bina kaun meri bakwaas sunega? Here’s to every missed train and every perfect day.",
    letter:
      "Tere bina kaun meri bakwaas sunega? Here’s to every missed train and every perfect day.",
    photos: ["/photo2.webp", "/photo1.webp"],
    photoCaptions: ["Us, five minutes after missing the train", "Make a wish"],
    questions: [
      {
        prompt: "Why did we miss our train?",
        options: ["One last selfie", "A nap"],
        answer: 0,
      },
      {
        prompt: "What fixes almost everything?",
        options: ["A spreadsheet", "Chai and gossip"],
        answer: 1,
      },
    ],
  },
);
