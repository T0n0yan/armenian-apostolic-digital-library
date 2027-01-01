import { BookOpen, Check, Church, Code2, Sparkles, Type } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouteLoaderData } from "react-router";

import { applyTextSize, readStoredTextSize, TEXT_SIZE_MAX, TEXT_SIZE_MIN, TEXT_SIZE_STORAGE_KEY, writeStorage } from "../utils/theme";
import { readPreference, setPreference, type Motion, type ReadingFont, type TitleSize, type Toggle } from "../utils/preferences";
import { keepInPlace } from "../utils/keep-in-place";
import { Choice, Setting, Switch } from "./settings/controls";
import { ThemeSetting } from "./settings/theme-setting";

const sample = "Տերն է իմ հովիվը, ոչ մի բանի կարոտ չեմ լինի";

/** How the library looks and behaves on this device (the menu's settings view and /settings). */
export function SettingsPanel() {
  const [textSize, setTextSize] = useState(16);
  const [font, setFont] = useState<ReadingFont>("auto");
  const [titleSize, setTitleSize] = useState<TitleSize>("small");
  const [motion, setMotion] = useState<Motion>("full");
  const [alarmSound, setAlarmSound] = useState<Toggle>("on");
  const [dailyVerse, setDailyVerse] = useState<Toggle>("on");
  const [devMode, setDevMode] = useState<Toggle>("off");
  const isAdmin = Boolean((useRouteLoaderData("root") as { isAdmin?: boolean } | undefined)?.isAdmin);
  const signedIn = Boolean((useRouteLoaderData("root") as { signedIn?: boolean } | undefined)?.signedIn);
  // Կիրակնօրյա հարցի վիճակը՝ սերվերից (բեռնվում է միայն մուտք գործածի համար)։
  const [sundayOn, setSundayOn] = useState<boolean | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    void fetch("/api/sunday").then((response) => response.json() as Promise<{ promptOn?: boolean }>).then((answer) => setSundayOn(answer.promptOn ?? true)).catch(() => undefined);
  }, [signedIn]);
  const toggleSunday = async (on: boolean) => {
    setSundayOn(on);
    const response = await fetch("/api/sunday", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: on }) }).catch(() => null);
    if (!response?.ok) setSundayOn(!on);
  };
  useEffect(() => {
    setTextSize(readStoredTextSize());
    setFont(readPreference("readingFont"));
    setTitleSize(readPreference("titleSize"));
    setMotion(readPreference("motion"));
    setAlarmSound(readPreference("alarmSound"));
    setDailyVerse(readPreference("dailyVerse"));
    setDevMode(readPreference("devMode"));
  }, []);

  return (
      <div className="grid gap-3">
        <ThemeSetting />

        <Setting icon={<Type aria-hidden="true" size={18} />} title="Տառաչափ" hint={`${textSize} px`}>
          <input className="w-full accent-[#b07d2e]" type="range" min={TEXT_SIZE_MIN} max={TEXT_SIZE_MAX} step={1} value={textSize} aria-label="Տառաչափ"
            onChange={(event) => { const next = Number(event.target.value); setTextSize(next); writeStorage(TEXT_SIZE_STORAGE_KEY, String(next)); keepInPlace(event.target, () => applyTextSize(next)); }} />
          <div className="flex justify-between text-faint"><span className="text-[0.75rem]">Աա</span><span className="text-[1.25rem]">Աա</span></div>
        </Setting>

        <Setting icon={<BookOpen aria-hidden="true" size={18} />} title="Ընթերցանության տառատեսակ" hint="«Ըստ բաժնի»՝ աղոթքներն ու սաղմոսները Արիան գրքով, մնացածը՝ իրենց տառատեսակով։">
          <Choice columns={4} value={font} onChange={(next) => { setFont(next); setPreference("readingFont", next); }} options={[
            { value: "auto", label: "Ըստ բաժնի", sample: <span className="text-[1.0625rem] leading-none">Աա</span> },
            { value: "book", label: "Արիան", sample: <span className="font-book text-[1.1875rem] leading-none">Աա</span> },
            { value: "serif", label: "Նոտո", sample: <span className="font-noto text-[1.125rem] leading-none">Աա</span> },
            { value: "sans", label: "Պարզ", sample: <span className="font-sans text-[1.125rem] leading-none">Աա</span> },
          ]} />
          <p className={`m-0 rounded-control bg-subtle px-3.5 py-2.5 text-center text-ink ${font === "book" ? "font-book" : font === "serif" ? "font-noto" : "font-sans"}`} style={{ fontSize: textSize + 1, lineHeight: 1.7 }}>{sample}</p>
        </Setting>

        <Setting icon={<span className="font-noto text-[0.9375rem] font-bold">Ա</span>} title="Վերնագրերի չափ">
          <Choice value={titleSize} onChange={(next) => { setTitleSize(next); setPreference("titleSize", next); }} options={[
            { value: "small", label: "Փոքր", sample: <span className="font-noto text-[0.9375rem] leading-none">Ա</span> },
            { value: "medium", label: "Միջին", sample: <span className="font-noto text-[1.1875rem] leading-none">Ա</span> },
            { value: "large", label: "Մեծ", sample: <span className="font-noto text-[1.4375rem] leading-none">Ա</span> },
          ]} />
          {/* Shows right here how page titles will look. */}
          <p className="m-0 rounded-control bg-subtle px-3.5 py-3 text-center font-noto font-medium leading-tight text-ink transition-[font-size] duration-200" style={{ fontSize: `${(titleSize === "small" ? 0.85 : titleSize === "large" ? 1.18 : 1) * 26}px` }}>Սաղմոս Դաւթի</p>
        </Setting>

        <Setting icon={<Sparkles aria-hidden="true" size={18} />} title="Այլ">
          <Switch label="Օրվա համարը գլխավոր էջում" checked={dailyVerse === "on"} onChange={(on) => { const next = on ? "on" : "off"; setDailyVerse(next); setPreference("dailyVerse", next); }} />
          <Switch label="Հիշեցման զանգի ձայնը" checked={alarmSound === "on"} onChange={(on) => { const next = on ? "on" : "off"; setAlarmSound(next); setPreference("alarmSound", next); }} />
          <Switch label="Անիմացիաներ" checked={motion === "full"} onChange={(on) => { const next = on ? "full" : "reduced"; setMotion(next); setPreference("motion", next); }} />
        </Setting>

        {signedIn ? (
          // Կիրակնօրյա հարցը («Եղե՞լ եք Պատարագի») և ծանուցումը. պահվում է հաշվում։
          <Setting icon={<Church aria-hidden="true" size={18} />} title="Սուրբ Պատարագ" hint="Կիրակի օրերին և մեծ տոներին հարցնում ենք՝ եղե՞լ եք Պատարագի։ Պատասխանները երևում են «Իմ տարին»-ում։">
            <Switch label="Կիրակնօրյա հարց" checked={sundayOn ?? true} onChange={(on) => void toggleSunday(on)} />
          </Setting>
        ) : null}

        {isAdmin ? (
          // Admins only: lifts the copy/selection protections to work with the texts.
          <Setting icon={<Code2 aria-hidden="true" size={18} />} title="Մշակողի ռեժիմ">
            <Switch label="Թույլատրել ընտրել և պատճենել" checked={devMode === "on"} onChange={(on) => { const next = on ? "on" : "off"; setDevMode(next); setPreference("devMode", next); }} />
          </Setting>
        ) : null}

        <p className="m-0 flex items-center justify-center gap-1.5 text-[0.75rem] text-faint"><Check aria-hidden="true" size={14} /> Փոփոխությունները պահվում են անմիջապես</p>
      </div>
  );
}

/*
 * Ինչ է անում այս ֆայլը. կարգավորումների քարտերը (լուսավորություն, տառաչափ, տառատեսակ և մյուսները)։
 * Ցույց են տալիս մենյուն (components/site-nav.tsx) և /settings էջը (routes/settings.tsx)։
 */
