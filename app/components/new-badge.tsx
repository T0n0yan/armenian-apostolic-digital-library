import { useIsNewSection } from "../utils/new-sections";

/** Փոքր ոսկեգույն «Նոր»՝ քանի դեռ մարդը այդ բաժինը չի բացել։ */
export function NewBadge({ path, className = "" }: { path: string; className?: string }) {
  if (!useIsNewSection(path)) return null;
  return <span className={`shrink-0 rounded-chip bg-[linear-gradient(135deg,#e2c27e,#c8983f)] px-2 py-0.5 font-sans text-[0.6875rem] leading-[1rem] font-bold text-[#2a1708] ${className}`}>Նոր</span>;
}

// Ինչ է անում այս ֆայլը. «Նոր» նշանը գլխավոր էջի քարտերին, մենյուի սալիկներին և «Կարգեր և վարքեր»-ի ցանկերին։
