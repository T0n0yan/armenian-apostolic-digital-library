import { LocateFixed, Monitor, Moon, Sun, SunMoon } from "lucide-react";
import { useEffect, useState } from "react";

import { sunTimes } from "../../../shared/theme";
import { formatClock } from "../../utils/armenian-date";
import { readSunPlace, saveSunPlace } from "../../utils/preferences";
import { applyThemePreference, readStoredThemePreference, THEME_STORAGE_KEY, writeStorage, type ThemePreference } from "../../utils/theme";
import { Choice, Setting } from "./controls";

/** «Կայքի լուսավորություն» քարտը։ */
export function ThemeSetting() {
  const [theme, setTheme] = useState<ThemePreference>("system");
  const [sunText, setSunText] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [hasSunPlace, setHasSunPlace] = useState(false);

  useEffect(() => { setTheme(readStoredThemePreference()); }, []);

  // Today's sunrise and sunset for the "sun" theme.
  // Հաշվում ենք միշտ (ոչ միայն «Ըստ ժամի»-ի ժամանակ), որ թաքնված բացատրությունը նույն երկարությունն ունենա, և բաժինը չցատկի։
  useEffect(() => {
    setHasSunPlace(Boolean(readSunPlace()));
    const place = readSunPlace() ?? { latitude: 40.18, longitude: 44.51 };
    const times = sunTimes(new Date(), place.latitude, place.longitude);
    const time = formatClock;
    setSunText(times ? `Բաց՝ ${time(times.sunrise)}-ից, մուգ՝ ${time(times.sunset)}-ից${readSunPlace() ? "" : " (Երևանի ժամով)"}` : null);
  }, [locating]);

  // Նախ ընտրված կոճակը (անմիջապես երևում է), հետո՝ գույների փոխումը հաջորդ կադրում։
  const chooseTheme = (next: ThemePreference) => {
    setTheme(next);
    writeStorage(THEME_STORAGE_KEY, next);
    requestAnimationFrame(() => setTimeout(() => applyThemePreference(next), 0));
  };
  const locate = () => {
    if (!("geolocation" in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => { saveSunPlace(position.coords); applyThemePreference("sun"); setLocating(false); },
      () => setLocating(false),
      { maximumAge: 86_400_000, timeout: 10_000 },
    );
  };

  return (
    <Setting icon={<SunMoon aria-hidden="true" size={18} />} title="Կայքի լուսավորություն" hint={
      // Բոլոր բացատրությունները նույն տեղում են (երևում է միայն ընտրվածը), որ բաժնի բարձրությունը
      // չփոխվի և թեման փոխելիս վահանակը չցատկի։
      <span className="grid">
        {(["system", "sun", "light", "dark"] as const).map((option) => (
          <span key={option} className={`[grid-area:1/1] ${option === theme ? "" : "invisible"}`}>
            {option === "sun" ? (
              <>
                {sunText ?? "Ցերեկը բաց, երեկոյից մուգ"}
                <br />
                <button className="mt-1 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-control border border-edge bg-transparent px-2.5 text-[0.75rem] font-semibold text-gold-bright" type="button" onClick={locate} disabled={locating}>
                  <LocateFixed aria-hidden="true" size={14} /> {hasSunPlace ? "Թարմացնել իմ վայրը" : "Օգտագործել իմ վայրը"}
                </button>
              </>
            ) : option === "system" ? "Ինչպես Ձեր հեռախոսում (կամ Telegram-ում)" : option === "light" ? "Միշտ բաց" : "Միշտ մուգ"}
          </span>
        ))}
      </span>
    }>
      <Choice columns={4} value={theme} onChange={chooseTheme} options={[
        { value: "system", label: "Սարքի պես", icon: <Monitor aria-hidden="true" size={17} /> },
        { value: "sun", label: "Ըստ ժամի", icon: <SunMoon aria-hidden="true" size={17} /> },
        { value: "light", label: "Բաց", icon: <Sun aria-hidden="true" size={17} /> },
        { value: "dark", label: "Մուգ", icon: <Moon aria-hidden="true" size={17} /> },
      ]} />
    </Setting>
  );
}

/*
 * Ինչ է անում այս ֆայլը. «Կայքի լուսավորություն» քարտը՝ սարքի պես, ըստ ժամի, բաց կամ մուգ։
 * Ցույց է տալիս components/settings-panel.tsx-ը։
 */
