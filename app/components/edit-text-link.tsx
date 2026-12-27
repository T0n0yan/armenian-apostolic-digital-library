import { Pencil } from "lucide-react";
import { Link, useRouteLoaderData } from "react-router";

/** «✎ Խմբագրել» հղում տիրոջ համար (կայքի տեքստը՝ /admin/texts/<բանալի>)։ Մյուսները ոչինչ չեն տեսնում։ */
export function EditTextLink({ editKey, className = "" }: { editKey: string; className?: string }) {
  const owner = Boolean((useRouteLoaderData("root") as { showAdminLink?: boolean } | undefined)?.showAdminLink);
  if (!owner) return null;
  return (
    <Link className={`inline-flex w-fit items-center gap-1 text-[0.8125rem] font-semibold text-gold-bright ${className}`} to={`/admin/texts/${encodeURIComponent(editKey)}`}>
      <Pencil aria-hidden="true" size={13} />Խմբագրել տեքստը
    </Link>
  );
}

// Ինչ է անում այս ֆայլը. տիրոջ «Խմբագրել տեքստը» հղումը «Կարգեր և վարքեր»-ի էջերում. կանչում են situation-steps.tsx, church-v3/topics.tsx։
