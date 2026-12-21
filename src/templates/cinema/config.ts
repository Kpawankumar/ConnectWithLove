import { define } from "../model";
export default define(
  {
    id: "CWL014",
    slug: "cinema",
    name: "Cinematic Memories",
    price: 299,
    validityDays: 180,
    maximumPhotos: 20,
    categories: ["Anniversary", "Special Moments", "Family"],
    type: "Album",
    description: "Choose a viewer and explore chapters of your very own film.",
    features: ["Viewer selection", "Poster gallery", "Full-screen chapters"],
    color: "#161516",
    ink: "#f5c99c",
    legacy: [],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message:
      "When the credits roll, it’s the quiet moments with you I want to play again.",
    letter:
      "When the credits roll, it’s the quiet moments with you I want to play again.",
    photos: ["/photo0.webp", "/photo3.webp", "/photo4.webp", "/photo1.webp"],
    photoCaptions: [
      "The last light on the shore",
      "A walk that lasted hours",
      "A promise in marigolds",
      "Make a wish",
    ],
  },
);
