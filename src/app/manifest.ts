import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ConnectWithLove",
    short_name: "ConnectWithLove",
    start_url: "/",
    display: "standalone",
    theme_color: "#bb2552",
    background_color: "#fffdfb",
    icons: [192, 512].map((size) => ({
      src: "/wordmark-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
