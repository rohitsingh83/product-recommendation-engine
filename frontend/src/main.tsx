import "@fontsource/mukta/latin-400.css";
import "@fontsource/mukta/latin-600.css";
import "@fontsource/yatra-one/latin-400.css";
import "@fontsource/yatra-one/devanagari-400.css";
import "./styles/base.css";
import "./styles/parts.css";
import "./styles/pages.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { VisitProvider } from "./lib/visit";

createRoot(document.getElementById("root")!).render(
  <StrictMode><VisitProvider><App /></VisitProvider></StrictMode>,
);
