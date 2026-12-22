export default {
  devIndicators: false,
  serverExternalPackages: ["pg", "sharp"],
  async headers() {
    return [
      {
        source: "/:area(gift|account|customize|order|orders|checkout|payment|order-confirmation|admin|track-order|api)/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};
