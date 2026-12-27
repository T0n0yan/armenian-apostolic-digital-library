import { env } from "cloudflare:workers";
import { Check, ImagePlus, LoaderCircle, LocateFixed, LogIn, MapPin, Plus, Send, Trash2 } from "lucide-react";
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { data, Link, useActionData, useNavigation, useSubmit } from "react-router";

import { UploadTileView, usePhotoUploads } from "../components/photo-upload-tiles";
import type { Route } from "./+types/place-new";
import { getOptionalTelegramUser, requireSameOriginUserRequest, requireTelegramUser } from "../auth/telegram-user.server";
import { RouteErrorPage } from "../components/error-page";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { fieldControl, fieldHint, panelSection, primaryButton } from "../components/ui-styles";
import { createWebPlace, openWebPlaces } from "../data/place-web.server";
import { getPlace } from "../data/places.server";
import { PHOTO_BYTES, readWebPlace, WEB_PHOTO_LIMIT, type WebPlaceErrors } from "../utils/place-web-form";
import { rateKey, tooMany, withinRateLimit, type RateLimiter } from "../utils/rate-limit";
import { clergyName, CLERGY_RANKS } from "../utils/clergy-titles";
import { findMyPosition, type LocationFailure } from "../utils/my-location";
import { ACTIVE_LABELS, parseCoordinates, PLACE_KINDS, type PlaceKind } from "../utils/places";
import { ACCESS_PARTS, accessButton, type AccessKey } from "../utils/place-answers";
import { PLACE_REGIONS, splitRegion } from "../utils/place-regions";

type Bindings = { DB: D1Database; MEDIA: R2Bucket };

export function meta() {
  return [{ title: "Ավելացնել սրբավայր — Apostolic.am" }, { name: "robots", content: "noindex" }];
}

/** «?place=<id>»՝ քարտեզում արդեն եղած տեղի տվյալների լրացում (նոր տեղ չի ստեղծվում)։ */
async function targetPlace(id: string | null) {
  if (!id || id.length > 120) return null;
  const place = await getPlace(env.DB, id, { publishedOnly: true });
  return place ? { id: place.id, name: place.name, kind: place.kind, latitude: place.latitude, longitude: place.longitude, region: place.region } : null;
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getOptionalTelegramUser(request);
  const target = await targetPlace(new URL(request.url).searchParams.get("place"));
  return data(
    { signedIn: Boolean(user), name: user?.displayName ?? "", waiting: user ? await openWebPlaces(env.DB, user.id) : 0, target },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function action({ request }: Route.ActionArgs) {
  requireSameOriginUserRequest(request);
  if (!(await withinRateLimit((env as unknown as { WRITE_RATE_LIMIT?: RateLimiter }).WRITE_RATE_LIMIT, rateKey(request, "place-new")))) return data({ errors: { form: "Չափազանց շատ հարցումներ։ Փորձեք մի փոքր ուշ։" } as WebPlaceErrors, sent: false }, { status: 429 });
  const user = await requireTelegramUser(request);
  const { DB, MEDIA } = env as unknown as Bindings;
  const form = await request.formData();
  const target = await targetPlace(String(form.get("placeId") ?? "") || null);
  const place = readWebPlace(form);
  if (Object.keys(place.errors).length) return data({ errors: place.errors, sent: false }, { status: 400 });
  const result = await createWebPlace(DB, MEDIA, user, place, fetch, target?.id ?? null);
  if ("error" in result) return data({ errors: { form: result.error } as WebPlaceErrors, sent: false }, { status: 429 });
  return { errors: {} as WebPlaceErrors, sent: true };
}

// The kinds that can be working churches (a chapel or shrine isn't asked about the Liturgy).
const SERVING_KINDS = new Set<PlaceKind>(["church", "monastery", "complex"]);

const LOCATION_FAILURES: Record<LocationFailure, string> = {
  denied: "Տեղորոշման թույլտվություն չկա։ Տեղադրեք Google Maps-ի հղումը ներքևում։",
  unavailable: "Միացրեք հեռախոսի տեղորոշումը (GPS) և փորձեք կրկին, կամ տեղադրեք Google Maps-ի հղումը ներքևում։",
  timeout: "Տեղը ժամանակին չորոշվեց։ Փորձեք կրկին կամ տեղադրեք Google Maps-ի հղումը ներքևում։",
  unsupported: "Այս բրաուզերը չի որոշում տեղը։ Տեղադրեք Google Maps-ի հղումը ներքևում։",
};

/** One numbered block of the form, with its question and an optional note. */
/** Քայլի վերնագրի id-ն. դաշտերը և ընտրությունները դրանով են անվանվում (TalkBack-ը կարդում է «Անունը, դաշտ»)։ */
const StepTitle = createContext<string | undefined>(undefined);

function Step({ number, title, note, required, children }: { number: number; title: string; note?: string; required?: boolean; children: ReactNode }) {
  const titleId = useId();
  return (
    <StepTitle.Provider value={titleId}>
    <section className={`${panelSection} grid gap-3`} aria-labelledby={titleId}>
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] text-[0.8125rem] font-bold text-[#2a1708]">{number}</span>
        <div className="grid gap-0.5">
          <h2 id={titleId} className="m-0 text-[1rem] font-bold text-ink">{title}{required ? <span className="text-danger"> *</span> : null}</h2>
          {note ? <p className={fieldHint}>{note}</p> : null}
        </div>
      </div>
      {children}
    </section>
    </StepTitle.Provider>
  );
}

/** Buttons that act as one choice (a radio group), the picked one gold. */
function Choices({ name, options, value, onChange, label }: { name: string; options: Array<[string, string]>; value: string; onChange: (value: string) => void; label?: string }) {
  const stepTitle = useContext(StepTitle);
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label} aria-labelledby={label ? undefined : stepTitle}>
      <input type="hidden" name={name} value={value} />
      {options.map(([id, label]) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(value === id ? "" : id)}
          className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[0.8438rem] font-semibold transition-colors ${value === id ? "border-[rgb(217_181_111/70%)] bg-[rgb(217_181_111/18%)] text-gold-bright" : "border-edge bg-subtle text-muted"}`}>
          {value === id ? <Check aria-hidden="true" size={14} strokeWidth={3} /> : null}{label}
        </button>
      ))}
    </div>
  );
}

const problem = (text?: string, id?: string) => (text ? <p id={id} className="m-0 text-[0.8125rem] font-semibold text-danger" role="alert">{text}</p> : null);
/** Սխալ ունեցող դաշտը. screen reader-ը կարդում է «սխալ» և սխալի տեքստը։ */
const invalid = (text: string | undefined, id: string) => (text ? { "aria-invalid": true, "aria-describedby": id } : {});

/**
 * «Ավելացնել սրբավայր»: the bot's /place questions on one page, for readers without Telegram
 * (signed in with Google) as well as with it. It reaches the team the same way; nothing is shown
 * on the map until an admin checks it.
 */
export default function PlaceNew({ loaderData }: Route.ComponentProps) {
  const answer = useActionData<typeof action>();
  const navigation = useNavigation();
  const submit = useSubmit();
  const sending = navigation.state !== "idle" && navigation.formMethod === "POST";
  const errors: WebPlaceErrors = answer?.errors ?? {};
  const target = loaderData.target;
  const [kind, setKind] = useState<string>(target?.kind ?? "");
  const [active, setActive] = useState("");
  const [location, setLocation] = useState(target ? `${target.latitude.toFixed(6)}, ${target.longitude.toFixed(6)}` : "");
  const [locating, setLocating] = useState<"idle" | "busy" | LocationFailure>("idle");
  const point = useMemo(() => parseCoordinates(location), [location]);
  // Նկարները վերբեռնվում են ընտրելուն պես, ամեն մեկն իր առաջընթացով. ձևը ուղարկում է միայն բանալիները։
  const uploads = usePhotoUploads("/places/new/photo", PHOTO_BYTES);
  const [clergy, setClergy] = useState<Array<{ role: string; name: string }>>([]);
  const [access, setAccess] = useState<Partial<Record<AccessKey, string>>>({});
  const [credit, setCredit] = useState<"name" | "anonymous">("name");
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { if (answer) top.current?.scrollIntoView({ behavior: "smooth" }); }, [answer]);

  if (!loaderData.signedIn) {
    return (
      <PageShell>
        <SiteNav />
        <PageHeader backTo="/places" backLabel="Սրբավայրեր" title={loaderData.target ? "Լրացնել տվյալները" : "Ավելացնել սրբավայր"} />
        <section className={`${panelSection} mx-auto mt-4 grid max-w-[520px] justify-items-center gap-3 text-center`}>
          <MapPin aria-hidden="true" size={30} className="text-gold" />
          <p className="m-0 text-[0.9375rem] leading-relaxed text-ink">Եկեղեցի կամ սրբավայր ավելացնելու համար մուտք գործեք <strong>Google</strong>-ով կամ <strong>Telegram</strong>-ով։ Այդպես թիմը կկարողանա կապվել Ձեզ հետ, եթե հարց լինի։</p>
          <Link className={primaryButton} to={`/saved`}><LogIn aria-hidden="true" size={17} /> Մուտք գործել</Link>
        </section>
      </PageShell>
    );
  }

  if (answer?.sent) {
    return (
      <PageShell>
        <SiteNav />
        <PageHeader backTo="/places" backLabel="Սրբավայրեր" title="Շնորհակալություն 🙏" />
        <section className={`${panelSection} mx-auto mt-4 grid max-w-[560px] justify-items-center gap-3 text-center`}>
          <span className="grid size-14 place-items-center rounded-full bg-[rgb(63_143_90/14%)] text-[#3f8f5a]"><Check aria-hidden="true" size={28} strokeWidth={2.6} /></span>
          <p className="m-0 text-[0.9375rem] leading-relaxed text-ink">{target ? `Ուղարկված է։ Թիմը կստուգի տեղեկությունը, և հաստատելուց հետո այն կավելանա «${target.name}»-ի էջում։` : "Ուղարկված է։ Թիմը կստուգի տեղեկությունը, և հաստատելուց հետո սրբավայրը կհայտնվի քարտեզում։"}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link className={primaryButton} to="/places">Քարտեզ</Link>
            <a className="inline-flex min-h-11 items-center rounded-button border border-[rgb(217_181_111/40%)] px-4 text-[0.875rem] font-semibold text-gold-bright no-underline" href="/places/new">Ավելացնել ևս մեկը</a>
          </div>
        </section>
      </PageShell>
    );
  }

  const locate = async () => {
    setLocating("busy");
    try {
      const here = await findMyPosition();
      setLocation(`${here.latitude.toFixed(6)}, ${here.longitude.toFixed(6)}`);
      setLocating("idle");
    } catch (failure) {
      setLocating((typeof failure === "string" ? failure : "unavailable") as LocationFailure);
    }
  };

  const room = WEB_PHOTO_LIMIT - uploads.tiles.length;

  // Նկարներն արդեն վերբեռնված են. ձևը գնում է իր դաշտերով և նկարների բանալիներով։
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (uploads.busy) return;
    void submit(new FormData(event.currentTarget), { method: "post", encType: "multipart/form-data", preventScrollReset: true });
  };

  const serving = SERVING_KINDS.has(kind as PlaceKind);
  return (
    <PageShell>
      <SiteNav />
      <div ref={top} />
      <PageHeader backTo={target ? `/places/${target.id}` : "/places"} backLabel={target ? target.name : "Սրբավայրեր"} title={target ? "Լրացնել տվյալները" : "Ավելացնել սրբավայր"} />
      <p className="mx-auto mt-1 mb-4 max-w-[600px] text-center text-[0.875rem] leading-relaxed text-muted">
        {target
          ? <>«{target.name}»-ն արդեն քարտեզում է։ Գրեք այն, ինչ գիտեք՝ Պատարագի ժամը, ծառայողները, նկարներ, պատմությունը։ Թիմը կստուգի և կավելացնի այս եկեղեցու էջում։</>
          : <>Պատմեք եկեղեցու, վանքի կամ մատուռի մասին։ Պարտադիր են միայն <span className="text-danger">*</span> նշվածները, մնացածը՝ ինչ գիտեք։ Թիմը կստուգի, հետո այն կհայտնվի քարտեզում։</>}
      </p>
      {errors.form ? <p className="mx-auto mb-3 max-w-[600px] rounded-button bg-[rgb(184_72_62/10%)] px-4 py-3 text-center text-[0.875rem] font-semibold text-danger" role="alert">{errors.form}</p> : null}
      <form method="post" encType="multipart/form-data" onSubmit={send} className="mx-auto grid w-full max-w-[680px] gap-4" noValidate>
        {target ? <input type="hidden" name="placeId" value={target.id} /> : null}
        <Step number={1} title="Անունը" required>
          <input className={fieldControl} name="name" aria-label="Անունը" {...invalid(errors.name, "place-error-name")} placeholder="Օր.՝ Սուրբ Գրիգոր Նարեկացի եկեղեցի" maxLength={120} required defaultValue={target?.name} />
          {problem(errors.name, "place-error-name")}
        </Step>

        <Step number={2} title="Տեսակը" required>
          <Choices name="kind" value={kind} onChange={setKind} options={Object.entries(PLACE_KINDS) as Array<[string, string]>} />
          {problem(errors.kind)}
        </Step>

        <Step number={3} title="Որտեղ է" required note="Եթե հիմա այնտեղ եք, սեղմեք «Ես այնտեղ եմ»։ Կամ բացեք Google Maps-ը, գտեք եկեղեցին, պատճենեք հղումը և տեղադրեք այստեղ։">
          <button type="button" onClick={() => void locate()} disabled={locating === "busy"}
            className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-button border border-[rgb(217_181_111/45%)] bg-[rgb(217_181_111/10%)] px-4 text-[0.875rem] font-semibold text-gold-bright disabled:cursor-wait">
            {locating === "busy" ? <LoaderCircle aria-hidden="true" size={17} className="animate-search-spin" /> : <LocateFixed aria-hidden="true" size={17} />} Ես այնտեղ եմ
          </button>
          {locating !== "idle" && locating !== "busy" ? <p className={fieldHint}>{LOCATION_FAILURES[locating]}</p> : null}
          <input className={fieldControl} name="location" aria-label="Տեղը՝ Google Maps-ի հղում կամ կոորդինատներ" {...invalid(errors.location, "place-error-location")} value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Google Maps-ի հղում կամ 40.1617, 44.2913" />
          {point ? (
            <a className="flex w-fit items-center gap-1.5 text-[0.8125rem] font-semibold text-[#3f8f5a] no-underline" href={`https://www.google.com/maps?q=${point.latitude},${point.longitude}`} target="_blank" rel="noreferrer">
              <Check aria-hidden="true" size={15} /> Տեղը գտնված է՝ {point.latitude.toFixed(5)}, {point.longitude.toFixed(5)} · ստուգել քարտեզում ↗
            </a>
          ) : null}
          {/* Մարզը՝ միայն 11-ից (ազատ տեքստը «Գ. Առինջ»-ի պես առանձին «մարզ» էր դառնում)։ Չընտրեք՝ կորոշվի տեղից։ */}
          <div className="grid gap-2 sm:grid-cols-2">
            <select className={fieldControl} name="regionCode" defaultValue={target ? splitRegion(target.region).code ?? "" : ""} aria-label="Մարզ">
              <option value="">Մարզ՝ ինքնաբերաբար (ըստ տեղի)</option>
              {PLACE_REGIONS.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
            </select>
            <input className={fieldControl} name="settlement" placeholder="Բնակավայր (ոչ պարտադիր)" maxLength={80} defaultValue={target ? splitRegion(target.region).settlement : ""} aria-label="Բնակավայր" />
          </div>
          {problem(errors.location, "place-error-location")}
        </Step>

        <Step number={4} title="Նկարներ" note={`Մինչև ${WEB_PHOTO_LIMIT} նկար։ Լավագույնն է, երբ ամբողջ շենքը երևում է։`}>
          {uploads.tiles.length ? (
            <div className="grid grid-cols-3 gap-2 min-[560px]:grid-cols-4">
              {uploads.tiles.map((tile) => <UploadTileView key={tile.id} tile={tile} aspect="aspect-square" onRemove={() => uploads.remove(tile.id)} onRetry={() => uploads.retry(tile)} />)}
            </div>
          ) : null}
          {uploads.tiles.filter((tile) => tile.status === "done" && tile.key).map((tile) => <input key={tile.id} type="hidden" name="photoKeys" value={tile.key} />)}
          {room > 0 ? (
            <label className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-button border border-dashed border-[rgb(217_181_111/55%)] px-4 text-[0.875rem] font-semibold text-gold-bright">
              <ImagePlus aria-hidden="true" size={17} /> {uploads.tiles.length ? "Ավելացնել ևս" : "Ընտրել նկարներ"}
              <input className="sr-only" type="file" accept="image/*" multiple onChange={(event) => { const input = event.currentTarget; uploads.add([...(input.files ?? [])].slice(0, room)); input.value = ""; }} />
            </label>
          ) : null}
          {problem(errors.photos)}
        </Step>

        {serving ? (
          <Step number={5} title="Գործո՞ղ է">
            <Choices name="active" value={active} onChange={setActive} options={Object.entries(ACTIVE_LABELS)} />
            {active === "yes" ? (
              <div className="grid gap-3 border-t border-edge pt-3">
                <label className="grid gap-1.5 text-[0.8438rem] font-semibold text-ink">Սուրբ Պատարագ<input className={fieldControl} name="liturgy" placeholder="Օր.՝ Կիրակի 10:00" maxLength={300} /></label>
                <label className="grid gap-1.5 text-[0.8438rem] font-semibold text-ink">Ժամերգություններ<input className={fieldControl} name="services" placeholder="Օր.՝ Ամեն օր 09:30 և 17:00" maxLength={500} /></label>
                <div className="grid gap-2">
                  <span className="text-[0.8438rem] font-semibold text-ink">Ծառայողներ</span>
                  {clergy.map((person, index) => (
                    <div key={index} className="grid gap-1.5 rounded-button bg-subtle p-2.5">
                      <div className="grid gap-2 min-[560px]:grid-cols-[200px_1fr_auto]">
                        <select className={fieldControl} name="clergyRole" aria-label={`Ծառայող ${index + 1}՝ կոչում`} value={person.role} onChange={(event) => setClergy(clergy.map((item, at) => (at === index ? { ...item, role: event.target.value } : item)))}>
                          {CLERGY_RANKS.map((rank) => <option key={rank.role} value={rank.role}>{rank.role}</option>)}
                        </select>
                        <input className={fieldControl} name="clergyName" aria-label={`Ծառայող ${index + 1}՝ անուն ազգանուն`} value={person.name} placeholder="Անուն Ազգանուն" maxLength={160}
                          onChange={(event) => setClergy(clergy.map((item, at) => (at === index ? { ...item, name: event.target.value } : item)))} />
                        <button type="button" aria-label="Հանել" onClick={() => setClergy(clergy.filter((_, at) => at !== index))} className="grid size-11 cursor-pointer place-items-center rounded-control border border-edge bg-transparent text-faint"><Trash2 aria-hidden="true" size={16} /></button>
                      </div>
                      {person.name.trim() ? <span className="px-1 text-[0.7812rem] text-muted">Կայքում՝ <strong className="text-ink">{clergyName(person.role, person.name)}</strong></span> : null}
                    </div>
                  ))}
                  <button type="button" onClick={() => setClergy([...clergy, { role: CLERGY_RANKS[6].role, name: "" }])}
                    className="inline-flex min-h-10 w-fit cursor-pointer items-center gap-1.5 rounded-control border border-edge bg-subtle px-3 text-[0.8125rem] font-semibold text-ink"><Plus aria-hidden="true" size={15} /> Ավելացնել ծառայող</button>
                </div>
              </div>
            ) : null}
          </Step>
        ) : null}

        <Step number={serving ? 6 : 5} title="Այցելություն">
          {active !== "renovation" ? <label className="grid gap-1.5 text-[0.8438rem] font-semibold text-ink">Բաց է<input className={fieldControl} name="openHours" placeholder="Օր.՝ Ամեն օր 09:00–18:00" maxLength={300} /></label> : null}
          {/* Ճանապարհը և մուտքը՝ 4 հարց, ինչպես բոտում։ */}
          {ACCESS_PARTS.map((part) => (
            <div key={part.key} className="grid gap-1.5">
              <span className="text-[0.8438rem] font-semibold text-ink">{part.icon} {part.label}</span>
              <Choices name={`access-${part.key}`} label={part.label} value={access[part.key] ?? ""} onChange={(value) => setAccess({ ...access, [part.key]: value })}
                options={part.options.map((option) => [option, accessButton(option)])} />
            </div>
          ))}
        </Step>

        <Step number={serving ? 7 : 6} title="Պատմություն և այն, ինչ գիտեք" note="Կառուցման տարին, հիշարժան դեպքեր, խաչքարեր, ավանդություններ։">
          <textarea className={`${fieldControl} min-h-[140px] resize-y leading-relaxed`} name="notes" aria-label="Պատմություն և այն, ինչ գիտեք" maxLength={1500} />
        </Step>

        <Step number={serving ? 8 : 7} title="Ձեր անունը կայքում">
          <Choices name="credit" value={credit} onChange={(value) => setCredit((value || "name") as "name" | "anonymous")} options={[["name", "Նշել իմ անունը"], ["anonymous", "Անանուն"]]} />
          {credit === "name" ? <input className={fieldControl} name="creditName" aria-label="Անունը, ինչպես երևա կայքում" defaultValue={loaderData.name} maxLength={80} placeholder="Անունը, ինչպես երևա կայքում" /> : null}
        </Step>

        <button className={`${primaryButton} min-h-12 justify-self-center px-8 text-[0.9375rem]`} type="submit" disabled={sending || uploads.busy}>
          {sending || uploads.busy ? <LoaderCircle aria-hidden="true" size={18} className="animate-search-spin" /> : <Send aria-hidden="true" size={18} />}
          {uploads.busy ? "Նկարները վերբեռնվում են…" : sending ? "Ուղարկվում է…" : "Ուղարկել"}
        </button>
        {loaderData.waiting ? <p className="m-0 text-center text-[0.7812rem] text-faint">Ձեր ուղարկածներից {loaderData.waiting}-ը դեռ դիտվում է թիմի կողմից։</p> : null}
      </form>
    </PageShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} />;
}
