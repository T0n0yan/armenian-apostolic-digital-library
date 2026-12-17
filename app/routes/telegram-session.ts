import { env } from "cloudflare:workers";

import type { Route } from "./+types/telegram-session";
import {
  createTelegramSession,
  requireSameOriginUserRequest,
} from "../auth/telegram-user.server";
import { signInAppUser } from "../data/registered-notify.server";

export async function action({ request }: Route.ActionArgs) {
  requireSameOriginUserRequest(request);
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return Response.json({ authenticated: false }, { status: 415 });
  }

  const body = (await request.json().catch(() => null)) as {
    initData?: unknown;
  } | null;
  if (typeof body?.initData !== "string") {
    return Response.json({ authenticated: false }, { status: 400 });
  }

  const session = await createTelegramSession(request, body.initData);
  if (!session) {
    return Response.json({ authenticated: false }, { status: 401 });
  }

  await signInAppUser(env.DB, session.user, "Mini App");
  return Response.json(
    { authenticated: true },
    { headers: { "Set-Cookie": session.cookie } },
  );
}

// Ինչ է անում այս ֆայլը. Mini App-ի մուտքը (initData-ով). ստեղծում է session-ի cookie և գրանցում ընթերցողին (նորի մասին՝ ծանուցում թիմին)։
