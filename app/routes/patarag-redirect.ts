import { redirect } from "react-router";
import type { Route } from "./+types/patarag-redirect";

/** Հին հասցեն (/patarag)՝ մշտապես նորին (/liturgy). Telegram-ում կիսված հղումները չեն կոտրվում (#տողը՝ բրաուզերը պահում է)։ */
export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  return redirect(`/liturgy${url.search}`, 301);
}
