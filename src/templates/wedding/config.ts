import { define } from "../model";
export default define(
  {
    id: "CWL015",
    slug: "wedding",
    name: "Wedding Invitation",
    price: 499,
    validityDays: 180,
    maximumPhotos: 15,
    categories: ["Wedding"],
    type: "Invitation",
    description:
      "Open a floral invitation with ceremony times, directions and RSVP.",
    features: ["Wedding countdown", "Schedule", "Map", "RSVP", "Share"],
    color: "#fff8eb",
    ink: "#7d273e",
    legacy: ["wedding-diary", "just-married"],
    templateVersion: 1,
  },
  {
    recipientName: "Aanya",
    senderName: "Kabir",
    message:
      "With our families beside us, we’d love to begin this chapter with you.",
    letter:
      "With our families beside us, we’d love to begin this chapter with you.",
    photos: ["/photo4.webp", "/photo0.webp", "/photo3.webp"],
    photoCaptions: [
      "A promise in marigolds",
      "The last light on the shore",
      "A walk that lasted hours",
    ],
    specialDate: "2030-12-08",
    timelineEvents: [
      { date: "10:00 AM", title: "Haldi", note: "Garden courtyard" },
      { date: "05:30 PM", title: "Pheras", note: "Under the banyan tree" },
      { date: "08:00 PM", title: "Dinner", note: "Main lawn" },
    ],
    venue: "Alwar, Rajasthan",
    mapLink: "https://www.google.com/maps/search/?api=1&query=Alwar%2CIndia",
  },
);
