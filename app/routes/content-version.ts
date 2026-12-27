import { env } from "cloudflare:workers";
import { contentVersion } from "../data/content-version.server";
export async function loader() {
  const version = await contentVersion(env.DB);
  // Header-ը կարդում է service worker-ը (public/sw.js). տարբերակը փոխվելիս հարցնում է՝ որ էջերն են փոխվել։
  return Response.json({ version }, { headers: { "Cache-Control": "public, max-age=30", "X-Content-Version": version } });
}
