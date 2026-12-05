import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "@/App";
import "@/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Web fonts load per face on first use, and one first used mid-scroll (an
// italic deep in the landing page) re-lays out the whole page. Load the Latin
// faces while idle after the first paint instead.
const whenIdle = (fn: () => void) =>
  "requestIdleCallback" in window ? window.requestIdleCallback(fn) : setTimeout(fn, 1500);
whenIdle(() =>
  document.fonts.forEach((face) => {
    if (/U\+0+-0*FF(,|$)/i.test(face.unicodeRange)) void face.load().catch(() => undefined);
  }),
);
