export const site = {
  name: "ConnectWithLove",
  tagline: "Turning feelings into unforgettable experiences.",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "pawankumar731179@gmail.com",
  founder: {
    name: "Pawan Kumar",
    location: "Alwar, Rajasthan, India",
    education:
      "final-year B.E. Computer Science and Engineering student at MBM University",
    background:
      "full-stack development, AI/ML engineering and cloud deployment",
    social: {
      GitHub: "https://github.com/Kpawankumar",
      LinkedIn: "https://www.linkedin.com/in/pawankumar73/",
    },
  },
  nav: {
    "How it works": "/how-it-works",
    "Track order": "/track-order",
  },
  support: {
    "My account": "/account",
    "My orders": "/account/orders",
    "Custom request": "/custom-request",
    FAQ: "/faq",
    Contact: "/contact",
  },
  policies: {
    Privacy: "/privacy",
    Terms: "/terms",
    Refunds: "/refund",
    Delivery: "/delivery",
    Cancellation: "/cancellation",
    "Photo consent": "/consent",
  },
};
export const occasions = [
  "New Year",
  "Birthday",
  "Anniversary",
  "Love",
  "Friendship",
  "Apology",
  "Wedding",
  "Family",
  "Special Moments",
];
export function slugify(value: string) {
  return value.toLowerCase().replaceAll(" ", "-");
}
