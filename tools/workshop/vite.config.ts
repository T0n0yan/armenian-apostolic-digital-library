// Արհեստանոցի էջի հավաքումը։ Կայքի build-ի հետ կապ չունի։
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  root: here("web"),
  publicDir: false,
  build: { outDir: here("dist"), emptyOutDir: true, target: "es2022", chunkSizeWarningLimit: 1500 },
});

// Ինչ է անում այս ֆայլը. ասում է Vite-ին, ինչպես հավաքել web/-ը. կանչում է start.mjs-ը։
