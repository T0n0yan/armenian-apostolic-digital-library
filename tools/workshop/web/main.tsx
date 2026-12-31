// Արհեստանոցի էջի սկիզբը՝ եկեղեցիների ցանկը կամ բաց եկեղեցին։
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Editor } from "./editor";
import { Home } from "./home";
import { server } from "./server";
import { store, useStore } from "./store";
import "./base.css";
import "./editor.css";
import "./panels.css";

function App() {
  const { project, toast } = useStore();
  useEffect(() => { server.me().then(({ local }) => store.set({ local })).catch(() => undefined); }, []);
  return (
    <>
      {project ? <Editor key={project.id} /> : <Home />}
      <div className="toast" role="status" data-on={Boolean(toast)}>{toast}</div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);

// Ինչ է անում այս ֆայլը. սկսում է էջը. կանչում է index.html-ը։
