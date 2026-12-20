import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development, "/api" requests are forwarded to the backend, so the browser
// sees one origin (no CORS problems, and the refresh cookie just works).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: process.env.VITE_PROXY_TARGET || "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
});
