import { ExternalLink, Link2 } from "lucide-react";
import { Link } from "react-router";
import type { GuideLink } from "../utils/guides";

/** Պատասխանի տակ՝ հղումներ (կայքի էջ կամ արտաքին) և տեսանյութ (եթե ադմինը ավելացրել է)։ */
export function AnswerExtras({ links = [], video }: { links?: GuideLink[]; video?: string | null }) {
  if (!links.length && !video) return null;
  return (
    <div className="grid gap-2">
      {video ? <video className="w-full rounded-button bg-black" src={video} controls preload="none" playsInline /> : null}
      {links.length ? (
        <ul className="m-0 grid list-none gap-1 p-0">
          {links.map((link) => (
            <li key={link.url}>
              {link.url.startsWith("/")
                ? <Link className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-gold-bright" to={link.url}><Link2 aria-hidden="true" size={14} />{link.title}</Link>
                : <a className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-gold-bright" href={link.url} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" size={14} />{link.title}</a>}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
