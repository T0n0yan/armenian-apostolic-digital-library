// Արհեստանոցի էջի սկիզբը Mac-ում։ Էկրանները՝ app/workshop/, նույնն են նաև կայքում։
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../../../app/workshop/app";
import "../../../app/workshop/base.css";
import "../../../app/workshop/editor.css";
import "../../../app/workshop/panels.css";

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);

// Ինչ է անում այս ֆայլը. սկսում է էջը. կանչում է index.html-ը։
