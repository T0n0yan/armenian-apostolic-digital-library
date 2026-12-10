import { useEffect, useState, useSyncExternalStore } from "react";

import { getPsalmCountdown, NEXT_PSALM_DELAY_MS, subscribePsalmCountdown } from "../utils/psalm-chain";

/** Հաջորդ սաղմոսի հաշվարկը այս նվագարկչի համար՝ { next, seconds } կամ null։ */
export function usePsalmCountdown(audio: HTMLAudioElement | null) {
  const countdown = useSyncExternalStore(subscribePsalmCountdown, getPsalmCountdown, () => null);
  const mine = countdown && audio && countdown.audio === audio ? countdown : null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!mine) return;
    setNow(Date.now());
    const tick = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(tick);
  }, [mine]);
  if (!mine) return null;
  return { next: mine.next, seconds: Math.max(1, Math.ceil((mine.endsAt - now) / 1000)) };
}

/** Ոսկեգույն օղակ կոճակի շուրջը, որը լցվում է 3 վրկ-ում (անիմացիաներն անջատած՝ չի երևում)։ */
export function PsalmCountdownRing() {
  return (
    <svg className="psalm-ring" viewBox="0 0 100 100" aria-hidden="true" style={{ "--ring-ms": `${NEXT_PSALM_DELAY_MS}ms` } as React.CSSProperties}>
      <circle className="psalm-ring-track" cx="50" cy="50" r="47" pathLength={100} />
      <circle className="psalm-ring-fill" cx="50" cy="50" r="47" pathLength={100} />
    </svg>
  );
}
