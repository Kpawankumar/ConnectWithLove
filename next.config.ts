export default {
  devIndicators: false,
  images: {
    localPatterns: [
      { pathname: "/photo*.webp", search: "" },
      { pathname: "/icon*.webp", search: "" },
      { pathname: "/previews/*.webp", search: "" },
    ],
  },
  serverExternalPackages: ["pg", "sharp"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' data:",
          },
        ],
      },
      {
        source:
          "/:area(auth|wishlist|gift|account|customize|order|orders|checkout|payment|order-confirmation|admin|track-order|api)/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};
