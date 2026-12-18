import type { MetadataRoute } from "next";

// Lets CineLog be installed from the browser ("Add to Home Screen" on iPhone/
// iPad, "Install app" in Chrome/Edge on Windows, Mac and Android) and open
// full-screen like a native app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CineLog — Good movies. Better people.",
    short_name: "CineLog",
    description: "Discover movies, get AI-powered recommendations, and track what you watch.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#08080f",
    theme_color: "#0a0b0d",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
