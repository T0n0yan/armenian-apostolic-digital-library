import { ChevronDown } from "lucide-react";
import { Link } from "react-router";
import type { LinkedGroup } from "../../data/linked-questions.server";
import { onSummaryClick } from "../../utils/smooth-details";
import { card, groupTitle } from "../etiquette-ui";
import { TextWithLists } from "../text-with-lists";

const divider = "border-t border-[rgb(150_110_50/14%)]";
const norm = (text: string) => text.toLocaleLowerCase("hy");

/** «Բոլոր հարցերը»՝ ՀՏՀ-ից հետո. ամեն հարցը բացվում է տեղում և ունի հղում իր էջին։ query՝ պարզ ֆիլտր։ */
export function LinkedQuestions({ groups, query }: { groups: LinkedGroup[]; query: string }) {
  const word = norm(query.trim());
  const shown = groups.map((group) => ({ ...group, items: word ? group.items.filter((item) => norm(`${item.q} ${item.a}`).includes(word)) : group.items }))
    .filter((group) => group.items.length);
  if (!shown.length) return null;
  return (
    <section className="mt-9 grid gap-1" id="all" aria-labelledby="all-questions">
      <h2 className="m-0 px-1 font-noto text-xl leading-tight font-semibold text-ink" id="all-questions">Բոլոր հարցերը</h2>
      <p className="m-0 px-1 text-sm text-muted">Հարցեր «Կարգեր և վարքեր»-ի մյուս էջերից</p>
      {shown.map(({ key, title, items }) => (
        <section key={key} className="mt-4 grid gap-2">
          <h3 className={groupTitle} id={`all-${key}`}>{title}</h3>
          <div className={`${card} overflow-hidden px-1`}>
            {items.map((item, index) => (
              <details key={item.href + item.q} className={`group scroll-mt-24 ${index ? divider : ""}`}>
                <summary onClick={onSummaryClick} className="paper-row flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-body-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
                </summary>
                <div className="grid gap-2 px-3 pb-3">
                  <TextWithLists className="reading-body text-sm leading-[1.65] text-ink" text={item.a} />
                  <Link className="relative w-fit text-sm font-semibold text-gold-bright after:absolute after:-inset-3 after:content-['']" to={item.href}>Կարդալ էջում →</Link>
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}

// Ինչ է անում այս ֆայլը. /church/questions-ի «Բոլոր հարցերը» մասը (մյուս էջերի հարցերը՝ բաժիններով). տվյալները՝ linked-questions.server.ts։
