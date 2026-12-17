import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
    // Same relative URLs as production, where vercel.json forwards these to Render.
    proxy: {
      "/api": "http://localhost:5000",
      "/sitemap.xml": "http://localhost:5000",
      "/rss.xml": "http://localhost:5000",
      "/rss/": "http://localhost:5000",
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
