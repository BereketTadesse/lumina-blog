import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { seedPostsIfEmpty } from "./lib/seed-posts";

seedPostsIfEmpty();

createRoot(document.getElementById("root")!).render(<App />);
