import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// `npm run dev` serves the UI only (port 8080). For /api (admin login,
// moderation, raaga lookup) run `npm run dev:full` (vercel dev), which serves
// both UI and edge functions together.
export default defineConfig({
  server: { host: "::", port: 8080 },
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
});
