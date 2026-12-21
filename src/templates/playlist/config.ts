import { define } from "../model";
export default define(
  {
    id: "CWL009",
    slug: "playlist",
    name: "Forever Playlist",
    price: 149,
    validityDays: 30,
    maximumPhotos: 8,
    categories: ["Love", "Friendship"],
    type: "Music",
    description:
      "Play a miniature record collection with a photo for each track.",
    features: ["Original melodies", "Photo covers", "Liner notes"],
    color: "#301b38",
    ink: "#ffb79f",
    legacy: ["across-the-miles"],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message: "Some songs take me straight back to you. This whole album does.",
    letter: "Some songs take me straight back to you. This whole album does.",
    photos: ["/photo0.webp", "/photo3.webp", "/photo2.webp"],
    photoCaptions: [
      "The last light on the shore",
      "A walk that lasted hours",
      "Us, five minutes after missing the train",
    ],
  },
);
