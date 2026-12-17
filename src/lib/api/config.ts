// Base URL of the weg_Blog backend.
// Set VITE_API_URL to override. Otherwise `npm run dev` talks to a local
// backend on port 5000 and production builds talk to the Render deployment.
export const API_BASE_URL: string =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? "http://localhost:5000" : "https://weg-blog.onrender.com");
