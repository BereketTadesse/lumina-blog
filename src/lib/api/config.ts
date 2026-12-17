// Base URL of the weg_Blog backend. Empty by default: the browser calls `/api/...`
// on its own origin, so the login cookie is first-party (Safari and private windows
// block it otherwise). Vercel forwards /api to Render (vercel.json); in development
// the Vite dev server forwards it to the local backend (vite.config.ts).
// Set VITE_API_URL only to bypass that, e.g. to point a local build at another server.
export const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? "";
