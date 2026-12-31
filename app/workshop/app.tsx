// Արհեստանոցի էջը՝ եկեղեցիների ցանկը կամ բաց եկեղեցին։
import { useEffect } from "react";
import { Editor } from "./editor";
import { Home } from "./home";
import { server } from "./server";
import { store, useStore } from "./store";

export function App() {
  const { project, toast } = useStore();
  useEffect(() => { server.me().then(({ local }) => store.set({ local })).catch(() => undefined); }, []);
  return (
    <>
      {project ? <Editor key={project.id} /> : <Home />}
      <div className="toast" role="status" data-on={Boolean(toast)}>{toast}</div>
    </>
  );
}

// Ինչ է անում այս ֆայլը. ընտրում է էկրանը. կանչում են main.tsx-ը (Mac) և site.client.tsx-ը (կայք)։
