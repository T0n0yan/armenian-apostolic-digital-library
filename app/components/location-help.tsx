import { LoaderCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import { deviceKind, onLocationAllowed, openLocationSettings, type DeviceKind, type LocationFailure } from "../utils/my-location";

const FAILURES: Record<LocationFailure, string> = {
  denied: "Տեղորոշման թույլտվություն չկա։",
  unavailable: "Միացրեք հեռախոսի տեղորոշումը (GPS)։ Այն անջատված է, կամ տեղը չհաջողվեց որոշել։",
  timeout: "Տեղը ժամանակին չհաջողվեց որոշել (ազդանշանը թույլ է)։",
  unsupported: "Այս բրաուզերը չի կարող որոշել ձեր տեղը։ Բացեք կայքը Chrome-ով կամ Safari-ով։",
};

/** Նույն սխալը կրկնվեց «Փորձել կրկին»-ից հետո. մարդը տեսնում է, որ կոճակը աշխատեց։ */
const STILL: Partial<Record<LocationFailure, string>> = {
  denied: "Տեղորոշումը դեռ արգելված է այս կայքի համար։",
  unavailable: "Հեռախոսի տեղորոշումը դեռ անջատված է։",
  timeout: "Կրկին չհաջողվեց ժամանակին որոշել տեղը։",
};

/**
 * Ինչպես միացնել տեղորոշումը՝ ըստ սարքի։ Մեկ անգամ մերժելուց հետո բրաուզերը նորից չի հարցնում.
 * մարդը ինքը պետք է փոխի կայքի կարգավորումը։
 */
const STEPS: Record<DeviceKind, Record<"denied" | "unavailable", string[]>> = {
  telegram: {
    denied: ["Սեղմեք «Բացել կարգավորումները» ներքևում", "Միացրեք «Տեղորոշում» (Location)", "Վերադարձեք և սեղմեք «Փորձել կրկին»"],
    unavailable: ["Հեռախոսի վերևի արագ մենյուից միացրեք «Տեղորոշում» (Location / GPS)", "Telegram-ի կարգավորումներում թույլատրեք տեղորոշումը", "Սեղմեք «Փորձել կրկին»"],
  },
  ios: {
    denied: [
      "Safari-ի հասցեի տողում սեղմեք «aA» (նոր տարբերակներում՝ ☰) նշանը",
      "«Կայքի կարգավորումներ» (Website Settings) → «Տեղորոշում» (Location) → «Թույլատրել» (Allow)",
      "Եթե այնտեղ «Տեղորոշում» չկա՝ «Կարգավորումներ» (Settings) → «Գաղտնիություն և անվտանգություն» → «Տեղորոշում»՝ միացնել, և «Safari-ի կայքեր» → «Հավելվածն օգտագործելիս» (While Using)",
      "Chrome-ով բացելիս՝ «Կարգավորումներ» → «Chrome» → «Տեղորոշում» → «Հավելվածն օգտագործելիս»",
      "Վերադարձեք և սեղմեք «Փորձել կրկին»",
    ],
    unavailable: ["«Կարգավորումներ» → «Գաղտնիություն և անվտանգություն» → «Տեղորոշում» (Location Services)՝ միացնել", "Վերադարձեք և սեղմեք «Փորձել կրկին»"],
  },
  android: {
    denied: [
      "Chrome-ի հասցեի տողի ձախ կողմում սեղմեք կայքի կարգավորումների պատկերակը (սահիչներով նշանը, հին տարբերակներում՝ 🔒)",
      "«Թույլտվություններ» (Permissions) → «Տեղորոշում» (Location) → «Թույլատրել» (Allow)",
      "Էջը ինքը կփորձի նորից. եթե ոչ՝ սեղմեք «Փորձել կրկին»",
    ],
    unavailable: ["Հեռախոսի վերևի արագ մենյուից միացրեք «Տեղորոշում» (Location)", "Սեղմեք «Փորձել կրկին»"],
  },
  desktop: {
    denied: ["Հասցեի տողի ձախ կողմում սեղմեք 🔒 նշանը", "«Տեղորոշում» (Location) → «Թույլատրել» (Allow)", "Էջը ինքը կփորձի նորից. եթե ոչ՝ սեղմեք «Փորձել կրկին»"],
    unavailable: ["Համակարգչի կարգավորումներում միացրեք տեղորոշումը", "Սեղմեք «Փորձել կրկին»"],
  },
};
const TIMEOUT_STEPS = ["Դուրս եկեք բաց տարածք կամ մոտեցեք պատուհանին", "Սեղմեք «Փորձել կրկին»"];

/**
 * Տեղորոշումը չստացվեց. ինչու, ինչպես միացնել, «Բացել կարգավորումները» (Telegram) և «Փորձել կրկին»։
 * retrying՝ փորձը ընթացքի մեջ է (կոճակը պտտվում է), repeated՝ նույն սխալը կրկնվեց։
 * Մերժվածի դեպքում լսում է թույլտվության փոփոխությունը և ինքը նորից փորձում է, երբ թույլ տան։
 */
export function LocationHelp({ failure, lead, onRetry, retrying = false, repeated = false }: {
  failure: LocationFailure; lead?: string; onRetry: () => void; retrying?: boolean; repeated?: boolean;
}) {
  const kind = deviceKind();
  const retry = useRef(onRetry);
  retry.current = onRetry;
  useEffect(() => {
    if (failure !== "denied" || retrying) return;
    return onLocationAllowed(() => retry.current());
  }, [failure, retrying]);
  const steps = failure === "timeout" ? TIMEOUT_STEPS : failure === "unsupported" ? null : STEPS[kind][failure];
  return (
    <div className="grid gap-2 rounded-button border border-[rgb(184_72_62/45%)] bg-[rgb(184_72_62/10%)] px-3.5 py-3 text-[13px] leading-relaxed text-ink" role="alert" aria-busy={retrying}>
      <strong className="text-[#c4574b]">{(repeated && STILL[failure]) || FAILURES[failure]}{lead ? ` ${lead}` : ""}</strong>
      {steps ? (
        <ol className="m-0 grid gap-1 pl-5 text-[12.5px] text-muted">
          {steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {kind === "telegram" ? <button type="button" className="min-h-9 cursor-pointer rounded-control border border-edge bg-subtle px-3 text-[12.5px] font-semibold text-gold-bright" onClick={() => openLocationSettings()}>Բացել կարգավորումները</button> : null}
        <button type="button" disabled={retrying} className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-control border-0 bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] px-3 text-[12.5px] font-bold text-[#2a1708] disabled:cursor-wait disabled:opacity-80" onClick={onRetry}>
          {retrying ? <><LoaderCircle className="animate-search-spin" aria-hidden="true" size={15} /> Ստուգում եմ…</> : "Փորձել կրկին"}
        </button>
      </div>
    </div>
  );
}
