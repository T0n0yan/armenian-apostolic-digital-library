// «Կարգեր և վարքեր»-ը նոր դիզայնով. լիաէկրան սլայդեր 3D նկարներով, բոլոր էջերը՝ մեկ route-ում, որ անցումները չընդհատվեն։
import { env } from "cloudflare:workers";
import { useEffect, useRef } from "react";
import { redirect, useLocation, useNavigate, type ShouldRevalidateFunctionArgs } from "react-router";
import type { Route } from "./+types/church-v3";
import { loadFrame, loadTopic } from "../church-v3/content.server";
import { Experience } from "../church-v3/experience";
import { slideOf } from "../church-v3/parts";
import { newAddress, viewFromPath } from "../church-v3/path";
import type { Decks } from "../church-v3/types";
import { CHURCH_SUBTITLE, CHURCH_TITLE } from "../data/church";
import { notifyClergyQuestion } from "../data/clergy-questions-notify.server";
import { churchSection } from "../data/church-sections";
import { emailTeam } from "../data/email.server";
import { getGuide } from "../data/guides.server";
import { addSubmission } from "../data/questions.server";
import { SITUATIONS } from "../data/situations";
import { moveFind } from "../utils/find-flash";
import { newGuideBlockId } from "../utils/guide-old-ids";
import { isGuideSlug } from "../utils/guides";
import { rateKey, tooMany, withinRateLimit, type RateLimiter } from "../utils/rate-limit";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";

const missing = () => new Response("Not Found", { status: 404 });

/** Հասցեն մեր էկրաններից չէ. հին հասցեները տանում են նորերին, մնացածը՝ 404։ */
async function elsewhere(path: string, decks: Decks) {
  const [, , first, second, extra] = path.split("/");
  if (extra) return missing();
  const section = first === "section" ? churchSection(second) : undefined;
  if (section?.home) return redirect(section.home, 301);
  if (!isGuideSlug(first)) return missing();
  // Հին լատինատառ id-ն (օր.՝ mkrtutyun) տանում է նոր անգլերեն հասցեին
  const renamed = newGuideBlockId(first, second);
  if (renamed) return redirect(viewFromPath(`/church/${first}/${renamed}`, decks) ? `/church/${first}/${renamed}` : `/church/${first}#${renamed}`, 301);
  const guide = await getGuide(env.DB, first);
  if (guide?.kind !== "guide") return missing();
  // Սևագիրը և բաժիններում չեղած ուղեցույցը բացվում են պարզ էջով (սևագիրը՝ միայն խմբագրին)
  if (guide.status === "draft" || !viewFromPath(`/church/${first}`, decks)) return redirect(`/church/preview/${first}${second ? `#${second}` : ""}`);
  return second && guide.body.blocks.some((block) => block.id === second) ? redirect(`/church/${first}#${second}`) : missing();
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\.data$/u, "").replace(/(.)\/+$/u, "$1");
  const { decks, extras, moments } = await loadFrame(env.DB);
  const view = viewFromPath(path, decks);
  if (!view) throw await elsewhere(path, decks);
  if (view.item) {
    const item = SITUATIONS.find((one) => one.id === view.item);
    if (!item) throw missing();
    if (item.home) throw redirect(item.home, 301);
  }
  // Ուղիղ հղումով բացված էջի տեքստը՝ միանգամից էջի հետ, մյուսները բերվում են բացելիս (topic.ts)
  const year = view.kind === "read" && path === "/church/calendar" ? url.searchParams.get("year") : null;
  const topic = view.kind === "read" || view.kind === "asks" ? { path: year ? `${path}?year=${year}` : path, value: await loadTopic(env.DB, year ? `${path}?year=${year}` : path) } : null;
  if (topic && !topic.value) throw await elsewhere(path, { "": [] });
  return { decks, extras, moments, topic, origin: url.origin };
}

/** Ընթերցողի հարցը (/church/questions)՝ ադմինին. անանուն, կապը՝ կամավոր։ */
export async function action({ request }: Route.ActionArgs) {
  if (request.headers.get("origin") && new URL(request.url).origin !== request.headers.get("origin")) return { ok: false, error: "Սխալ հարցում։" };
  if (!(await withinRateLimit((env as { WRITE_RATE_LIMIT?: RateLimiter }).WRITE_RATE_LIMIT, rateKey(request, "ask")))) throw tooMany();
  const form = await request.formData();
  const question = String(form.get("question") ?? "").trim();
  // Թակարդ բոտերի համար (մարդը այս դաշտը չի տեսնում)
  if (form.get("website")) return { ok: true };
  if (question.length < 5) return { ok: false, error: "Գրեք հարցը մի քանի բառով։" };
  const contact = String(form.get("contact") ?? "");
  await addSubmission(env.DB, question, contact);
  // Ծանուցում թիմին՝ Telegram («Հարցեր հոգևորականին» թեմա) և email (questions@), որ հարցը չմնա միայն /admin/questions-ում
  const note = `❓ Նոր հարց կայքից (/church/questions)\n\n${question.slice(0, 1500)}${contact.trim() ? `\n\nԿապ՝ ${contact.trim().slice(0, 120)}` : ""}\n\nՊատասխանել՝ /admin/questions`;
  await Promise.all([notifyClergyQuestion(note).catch(() => false), emailTeam("Նոր հարց հոգևորականին", note, contact).catch(() => false)]);
  return { ok: true };
}

type VesselCard = { title: string; description: string; path: string; image: string };
/** 3D առարկայի հղման քարտը (?item=burvar). սպասքի բաժինը կարող է դեռ չլինել այս ճյուղում, դրա համար՝ glob։ */
const vesselCards = import.meta.glob<{ vesselCard: (search: string, origin: string) => VesselCard | null }>("../vessels3d/share.ts", { eager: true });
const vesselCard = (path: string, search: string, origin: string) => path === "/church/symbols" ? Object.values(vesselCards)[0]?.vesselCard(search, origin) : null;

export function meta({ loaderData, location }: Route.MetaArgs) {
  const view = loaderData && viewFromPath(location.pathname, loaderData.decks);
  if (!loaderData || !view) return [{ title: `${CHURCH_TITLE} — Apostolic.am` }];
  const { decks, topic, moments } = loaderData;
  const path = location.pathname.replace(/(.)\/+$/u, "$1");
  const home = [{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }];
  const page = (title: string, description: string, trail: { name: string; path: string }[], more: object[] = []) =>
    seoMeta({ title: `${title} — Apostolic.am`, description, path, jsonLd: [breadcrumbJsonLd([...home, ...trail]), ...more] });
  if (view.kind === "deck") return seoMeta({ title: `${CHURCH_TITLE} — Apostolic.am`, description: `${CHURCH_SUBTITLE}՝ պարզ և կարճ։`, path });
  if (view.kind === "asks") return page(`Հաճախ տրվող հարցեր. ${CHURCH_TITLE}`, topic?.value?.about ?? "Կարճ պատասխաններ հաճախ տրվող հարցերին։", [{ name: "Հաճախ տրվող հարցեր", path }]);
  if (view.kind === "when") {
    const item = moments.find((one) => one.id === view.item);
    return item ? page(`${item.title} — ${CHURCH_TITLE}`, item.short, [{ name: item.title, path }])
      : page(`Ի՞նչ անել, երբ… — ${CHURCH_TITLE}`, "Երեխա է ծնվել, ամուսնություն, մահ, խոստովանություն, տնօրհնեք, առաջին անգամ եկեղեցում՝ ինչ անել քայլ առ քայլ։", [{ name: "Ի՞նչ անել, երբ…", path }]);
  }
  const section = decks[""].find((slide) => slide.slug === view.deck)!;
  if (view.kind === "list") return page(`${section.title}. ${CHURCH_TITLE}`, section.text, [{ name: section.title, path }]);
  const vessel = vesselCard(path, location.search, loaderData.origin);
  if (vessel) return seoMeta({ ...vessel, origin: loaderData.origin, title: `${vessel.title}. ${CHURCH_TITLE} — Apostolic.am`, canonicalPath: path, jsonLd: [breadcrumbJsonLd([...home, { name: section.title, path: section.to }, { name: vessel.title, path: vessel.path }])] });
  const slide = slideOf(view, decks);
  const value = topic?.path.split("?")[0] === path ? topic.value : null;
  // Հարց ու պատասխանը՝ որոնողական համակարգերի համար (օր.՝ «գունավոր մոմեր»)
  const faq = value?.kind === "rules" ? value.topic.faq ?? [] : [];
  const questions = faq.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) }] : [];
  const year = value?.kind === "calendar" ? ` ${value.year}` : "";
  return page(`${slide.title}${year}. ${section.title}`, value?.about ?? slide.text, [{ name: section.title, path: section.to }, { name: slide.title, path }], questions);
}

/** Բրաուզերում արդեն եղած սլայդերը. դրանցով որոշվում է՝ նոր հասցեն մե՞րն է։ */
let known: Decks | null = null;

/** Բաժնի ներսում անցնելիս սերվերին նորից չդիմել. բոլոր սլայդներն արդեն այստեղ են, տեքստը գալիս է առանձին (topic.ts)։ */
export function shouldRevalidate({ currentUrl, nextUrl, formMethod, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  if (formMethod) return false;
  if (currentUrl.href === nextUrl.href) return defaultShouldRevalidate;
  return known && viewFromPath(nextUrl.pathname, known) ? false : defaultShouldRevalidate;
}

/** Թարմացումից հետո նույն սլայդերը մնում են նույն օբյեկտը, որ 3D-ն նորից չսկսվի։ */
function useSame<T>(value: T) {
  const kept = useRef(value);
  if (kept.current !== value && JSON.stringify(kept.current) !== JSON.stringify(value)) kept.current = value;
  return kept.current;
}

export default function Church({ loaderData }: Route.ComponentProps) {
  const decks = useSame(loaderData.decks);
  const moments = useSame(loaderData.moments);
  const extras = useSame(loaderData.extras);
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const first = useRef(true);
  // Հին #-ով հասցեն (/church/rites#matagh) միանգամից բացում է իր նոր էջը. առաջին անգամ՝ բեռնվելուց հետո (սերվերը #-ը չի տեսնում)
  const moved = newAddress(pathname, hash, decks);
  const view = viewFromPath((!first.current && moved) || pathname, decks) ?? { kind: "deck" as const, deck: "", index: 0 };
  useEffect(() => {
    known = decks;
    first.current = false;
    if (!moved) return;
    moveFind(pathname, moved);
    navigate(moved, { replace: true });
  }, [decks, moved, navigate, pathname]);
  return <Experience decks={decks} moments={moments} extras={extras} topic={loaderData.topic} route={view} />;
}

// Ինչ է անում այս ֆայլը. /church և նրա բոլոր էջերը (բաժիններ, թեմաներ, տոնացույց, հարցեր, «Ի՞նչ անել, երբ…») մեկ route-ով։
// Տվյալները՝ app/church-v3/content.server.ts, տեսքը՝ app/church-v3/experience.tsx։
