import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static HTML export, served by the FastAPI backend. trailingSlash emits login/index.html
  // so /login/ resolves under StaticFiles(html=True).
  output: "export",
  trailingSlash: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
