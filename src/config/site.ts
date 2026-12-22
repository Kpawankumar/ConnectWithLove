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
    Home: "/",
    "Explore Gifts": "/templates",
    Occasions: "/#occasions",
    "How It Works": "/how-it-works",
    Pricing: "/pricing",
    About: "/about",
  },
  support: {
    "My account": "/account",
    "Track order": "/track-order",
    "My Orders": "/account/orders",
    Wishlist: "/wishlist",
    "Custom request": "/custom-request",
    FAQ: "/faq",
    Contact: "/contact",
  },
  policies: {
    Privacy: "/privacy",
    Terms: "/terms",
    Refunds: "/refund",
    Delivery: "/delivery",
  },
  pricing: { Mini: 49, Essential: 99, Premium: 199, Deluxe: 299, Custom: 499 },
};
export const occasions = [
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
