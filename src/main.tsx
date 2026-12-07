import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";
import { applyTheme, followSystemTheme, readTheme } from "@/lib/theme";

// Before the first render, so a saved light or dark choice doesn't flash the other one.
applyTheme(readTheme());
followSystemTheme(() => readTheme());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
