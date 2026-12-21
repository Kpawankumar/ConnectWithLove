import { define } from "../model";
export default define(
  {
    id: "CWL005",
    slug: "love-story",
    name: "Our Love Story",
    price: 199,
    validityDays: 90,
    maximumPhotos: 12,
    categories: ["Anniversary", "Love"],
    type: "Album",
    description: "Scroll through your firsts, together, day by day.",
    features: ["Time together", "Milestone path", "Love letter"],
    color: "#fff1e9",
    ink: "#983c35",
    legacy: ["our-golden-days", "still-us"],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message:
      "Another year of reaching for your hand. I’d choose you all over again.",
    letter:
      "Another year of reaching for your hand. I’d choose you all over again.",
    photos: ["/photo3.webp", "/photo0.webp", "/photo4.webp"],
    photoCaptions: [
      "A walk that lasted hours",
      "The last light on the shore",
      "A promise in marigolds",
    ],
    specialDate: "2022-02-12",
    timelineEvents: [
      {
        date: "12 Feb 2022",
        title: "Our first walk",
        note: "Two cups of chai. One very long detour.",
      },
      {
        date: "06 Jun 2023",
        title: "Our first trip",
        note: "We chased the light all the way to the coast.",
      },
      {
        date: "18 Nov 2025",
        title: "We said yes",
        note: "A hundred marigolds and two happy families.",
      },
    ],
  },
);
