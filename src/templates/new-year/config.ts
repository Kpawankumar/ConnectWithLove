import { define } from "../model";

function edition(premium: boolean) {
  return define(
    {
      id: premium ? "CWL016" : "CWL017",
      slug: premium ? "new-year" : "new-year-classic",
      name: premium ? "New Year 2027 · Premium" : "New Year 2027 · Classic",
      price: premium ? 249 : 149,
      validityDays: 30,
      maximumPhotos: premium ? 12 : 6,
      categories: ["New Year", "Love"],
      type: "Celebration",
      description: premium
        ? "Watch roses bloom into your photo, then send a heart of love notes into the fireworks."
        : "Count down together, revisit your year in photos and open a personal letter under the fireworks.",
      features: [
        "Countdown",
        "Photo scrapbook",
        "Sealed letter",
        ...(premium
          ? [
              "Blooming roses",
              "Flower portrait",
              "Heart in flight",
              "Song dedications",
            ]
          : []),
        "Fireworks",
      ],
      color: "#110f2a",
      ink: "#ffedcf",
      legacy: [],
      templateVersion: 1,
    },
    {
      recipientName: "Aanya",
      senderName: "Kabir",
      message:
        "My favourite part of this year was the walk home after dinner, when you took my hand and we missed our turn on purpose.\n\nIn 2027, let’s keep taking the long way home.",
      songs: [
        {
          title: "Evening walk",
          note: "For every time we took the long way home.",
          src: "/audio/0.mp3",
        },
        {
          title: "Monsoon",
          note: "Our first dance in the rain.",
          src: "/audio/1.mp3",
        },
      ],
      photos: ["/photo0.webp", "/photo3.webp"],
      photoCaptions: [
        "The evening we forgot to check the time",
        "The long way home, hand in hand",
      ],
    },
  );
}
export const premium = edition(true);
export const classic = edition(false);
