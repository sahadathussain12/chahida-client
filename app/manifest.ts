import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Chahida",
    short_name: "Chahida",
    description: "Your everyday needs, one address.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#7c3aed",
    icons: [{ src: "/chahida-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
