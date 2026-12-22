import {useEffect, useRef, useState, type ReactNode} from "react";
import {ArrowLeft, Search} from "lucide-react";
import {Link, useNavigate} from "react-router";

import {paperPanel} from "./ui-styles";
import {PageFind} from "./page-find";
import { preloadTrchnatar } from "../utils/trchnatar";

type PageShellProps = {
    children: ReactNode; width?: "admin" | "content" | "library";
};
type PageHeaderProps = {
    backLabel?: ReactNode;
    backTo?: string;
    description?: ReactNode;
    /** Small gold line under the title; left out when it would repeat the back button. */
    eyebrow?: string;
    home?: boolean;
    /** Bird-letter (Թռչնագիր) initial, as prayers began in old manuscripts. Only prayers use it. */
    ornate?: boolean;
    /** Show the search shortcut in the header row (off on the search page itself). */
    showSearch?: boolean;
    /** The page searches by itself (the map's places): the search button calls this. Without it, the button narrows this page (PageFind). */
    onSearch?: () => void;
    /** Էջի սեփական որոնման դաշտը, որը բացվում է անկյունի կոճակից (սրբավայրեր)։ */
    search?: { open: boolean; onOpen: () => void; label?: string; field: ReactNode };
    title: ReactNode;
    /** Վերևի աջ անկյունի լրացուցիչ կոճակ (օր.՝ «Կիսվել» սրբավայրի էջում)՝ որոնման ձախ կողմում։ */
    action?: ReactNode;
    children?: ReactNode;
};
type EmptyStateProps = {
    children: ReactNode; icon?: ReactNode; title?: string;
};

export function EmptyState({children, icon, title}: EmptyStateProps) {
    return (<section
        className={`${paperPanel} grid justify-items-start gap-[9px] p-[22px] text-muted min-[560px]:p-[30px] min-[960px]:p-[38px]`}>
        {icon}
        {title ? <h2 className="m-0 text-[1rem] leading-[1.5rem] text-ink">{title}</h2> : null}
        <div className="text-[0.8125rem] leading-[1.25rem] [&>p]:m-0">{children}</div>
    </section>);
}

export function RouteErrorState({
    title = "Չհաջողվեց բացել էջը",
    description = "Ստուգիր կապը և փորձիր կրկին։",
}: { title?: string; description?: string }) {
    return (<EmptyState title={title}>
        <p>{description}</p>
        <button
            className="mt-3 min-h-11 cursor-pointer rounded-control border border-[rgb(217_181_111/24%)] bg-[rgb(217_181_111/9%)] px-4 text-[0.75rem] font-bold text-gold-bright"
            type="button"
            onClick={() => window.location.reload()}
        >
            Փորձել կրկին
        </button>
    </EmptyState>);
}

export function PageShell({children, width = "content"}: PageShellProps) {
    const maxWidth = width === "library" ? "max-w-[1180px]" : width === "admin" ? "max-w-[1160px]" : "max-w-[940px]";

    return (<main
        className={`relative mx-auto flex min-h-svh w-full flex-col ${maxWidth} pt-[calc(var(--tg-inset-top,0px)+12px)] pr-[calc(var(--tg-inset-right,0px)+14px)] pb-[calc(var(--tg-inset-bottom,0px)+var(--fab-space))] pl-[calc(var(--tg-inset-left,0px)+14px)] min-[560px]:pt-[calc(var(--tg-inset-top,0px)+20px)] min-[560px]:pr-[calc(var(--tg-inset-right,0px)+24px)]  min-[560px]:pl-[calc(var(--tg-inset-left,0px)+24px)] min-[960px]:pr-[calc(var(--tg-inset-right,0px)+32px)]  min-[960px]:pl-[calc(var(--tg-inset-left,0px)+32px)] min-[1440px]:pt-[calc(var(--tg-inset-top,0px)+26px)]`}
    >
        {children}
        {/* A quiet line at the very bottom of the page, however short the content: it should not draw the eye. */}
        <footer className="mt-auto grid pt-12 justify-items-center gap-1 text-center text-[0.75rem] leading-relaxed text-muted">
            <span>© {new Date().getFullYear()} Apostolic.am։ Բոլոր իրավունքները պաշտպանված են։</span>
            <nav className="flex flex-wrap items-center justify-center gap-x-2" aria-label="Կայքի մասին">
              <Link className="inline-flex min-h-8 items-center text-muted no-underline hover:underline" to="/mer-masin">Մեր մասին</Link>
              <span aria-hidden="true" className="text-faint select-none">·</span>
              <Link className="inline-flex min-h-8 items-center text-muted no-underline hover:underline" to="/kap">Կապ</Link>
              <span aria-hidden="true" className="text-faint select-none">·</span>
              <Link className="inline-flex min-h-8 items-center text-muted no-underline hover:underline" to="/ognutyun">Օգնություն</Link>
              <span aria-hidden="true" className="text-faint select-none">·</span>
              <Link className="inline-flex min-h-8 items-center text-muted no-underline hover:underline" to="/privacy">Գաղտնիություն</Link>
            </nav>
        </footer>
    </main>);
}

export function PageTitle({title, ornate = false}: { title: ReactNode; ornate?: boolean }) {
    if (!ornate || typeof title !== "string" || title.length === 0) {
        return <span className="font-noto">{title}</span>;
    }

    const [firstLetter, ...rest] = Array.from(title);
    preloadTrchnatar(firstLetter);

    return (<>
        {/* WebKit leaks the color font's palette into following text unless the glyph gets its own layer. */}
        <span className="font-trchnatar relative isolate inline-block align-[0.04em] text-[1.6em] leading-none font-normal">
            {firstLetter}
        </span>
        <span className="font-noto">{rest.join("")}</span>
    </>);
}

const headerSearchClass = "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-edge bg-subtle text-gold-bright no-underline transition-colors hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[rgb(217_181_111/42%)]";

export function HeaderSearchLink({onSearch}: { onSearch?: () => void }) {
    if (onSearch) return (<span className="ml-auto flex items-center gap-2"><button type="button" className={headerSearchClass} onClick={onSearch} aria-label="Որոնում" title="Որոնում">
        <Search aria-hidden="true" size={17} strokeWidth={2}/>
    </button></span>);
    return (<span className="ml-auto flex items-center gap-2"><Link
        className="grid size-9 shrink-0 place-items-center rounded-full border border-edge bg-subtle text-gold-bright no-underline transition-colors hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[rgb(217_181_111/42%)]"
        to="/search"
        aria-label="Որոնում"
        title="Որոնում"
    >
        <Search aria-hidden="true" size={17} strokeWidth={2}/>
    </Link></span>);
}

/** Long titles (whole questions, feast names) get a calmer size instead of filling the screen. */
function titleSize(title: ReactNode) {
    const length = typeof title === "string" ? Array.from(title).length : 0;
    if (length > 90) return "text-[1.125rem] leading-[1.625rem] tracking-[-0.1px] min-[560px]:text-[1.3125rem] min-[560px]:leading-[1.8125rem]";
    if (length > 50) return "text-[1.25rem] leading-[1.75rem] tracking-[-0.2px] min-[560px]:text-[1.5rem] min-[560px]:leading-[2rem]";
    return "text-[1.375rem] leading-[1.875rem] tracking-[-0.4px] min-[560px]:text-[1.75rem] min-[560px]:leading-[2.25rem] min-[960px]:text-[2.125rem] min-[960px]:leading-[2.625rem]";
}

export function PageHeader(props: PageHeaderProps) {
    const [finding, setFinding] = useState(false);
    // Առանց սեփական որոնման էջը որոնում է իր մեջ (PageFind)՝ նույն բացվող դաշտով։
    const search = props.search ?? (props.onSearch ? undefined : {
        open: finding, onOpen: () => setFinding(true), label: "Փնտրել այս էջում",
        field: <PageFind onClose={() => setFinding(false)} active={finding}/>,
    });
    return <HeaderBar {...props} search={search}/>;
}

/**
 * Անկյունի կլոր որոնման կոճակը, որը սահուն երկարում է և դառնում դաշտ (և հետ է փակվում)։
 * `children`-ը դաշտի պարունակությունն է (պատկերակ, input, փակելու կոճակ)։ Ծնողը պետք է լինի `relative`։
 */
export function ExpandingSearch({open, onOpen, label = "Որոնում", children}: { open: boolean; onOpen: () => void; label?: string; children: ReactNode }) {
    // Բաց որոնումը էջն իջնելիս «կպչում» է էկրանի վերևին, փակելիս՝ հետ է գնում անկյուն։
    const box = useRef<HTMLDivElement>(null);
    const [rowVisible, setRowVisible] = useState(true);
    useEffect(() => {
        const row = box.current?.parentElement;
        if (!open || !row || typeof IntersectionObserver === "undefined") { setRowVisible(true); return; }
        const observer = new IntersectionObserver(([entry]) => setRowVisible(entry.isIntersecting), {threshold: 0});
        observer.observe(row);
        return () => observer.disconnect();
    }, [open]);
    return (<div ref={box} className={`header-search ${open ? "is-open" : ""} ${open && !rowVisible ? "is-floating" : ""}`}>
        <button type="button" className="hs-toggle" onClick={onOpen} aria-label={label} title={label} aria-expanded={open} tabIndex={open ? -1 : 0}>
            <Search aria-hidden="true" size={17} strokeWidth={2}/>
        </button>
        <div className="hs-field" inert={!open}>{children}</div>
    </div>);
}

/** «← բաժին» հղումը. բաժնի էջը վերադառնում է սեղմված նյութի մոտ (use-return-anchor.ts)։ */
const BACK_STATE = { back: true };

/**
 * «← Ծնող» կոճակը (ամբողջ կայքում). եթե մարդը եկել է կայքի ներսից (պատմության մեջ կա նախորդ էջ),
 * վերադառնում է այնտեղ իսկական «հետ»-ով (ոլորման դիրքը վերականգնվում է), իսկ ուղիղ եկածը (հղում, Google,
 * նոր ներդիր)՝ ծնող էջ (`to`)։ react-router-ը պատմության ամեն քայլին տալիս է `idx`. 0՝ առաջին էջն է։
 */
export function BackLink({to, className, children}: { to: string; className: string; children: ReactNode }) {
    const navigate = useNavigate();
    return (<Link className={className} to={to} state={BACK_STATE} onClick={(event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const index = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (index > 0) { event.preventDefault(); navigate(-1); }
    }}>{children}</Link>);
}

function HeaderBar({action, backLabel, backTo, children, description, eyebrow, home = false, onSearch, search, ornate = false, showSearch = true, title}: PageHeaderProps) {
    return (<header
        className="
            flex
            flex-col
            gap-1
            items-center
            justify-center
            text-center
            rounded-control
            px-[2px]
            py-[5px]
            min-[560px]:gap-2
            min-[560px]:px-[6px]
            min-[560px]:pt-[24px]
            min-[560px]:pb-[20px]
            min-[960px]:px-[10px]
            min-[960px]:pt-[30px]
            min-[960px]:pb-[24px]
            min-[1440px]:pt-[34px]
            ">
        {(backTo && backLabel) || (showSearch && !home) || action ? (<div className="relative flex min-h-11 w-full items-center gap-2">
            {backTo && backLabel ? (<BackLink
                className="inline-flex min-h-11 min-w-0 items-center gap-[7px] rounded-control px-[2px] text-sm font-bold text-gold-bright no-underline transition-colors hover:text-ink"
                to={backTo}
            >
                <ArrowLeft aria-hidden="true" size={17} strokeWidth={2}/>
                <span className="truncate">{backLabel}</span>
            </BackLink>) : null}
            {showSearch && !home ? (search
                ? <ExpandingSearch open={search.open} onOpen={search.onOpen} label={search.label}>{search.field}</ExpandingSearch>
                : <HeaderSearchLink onSearch={onSearch}/>) : null}
            {action ? <div className={`absolute top-1/2 z-20 -translate-y-1/2 ${showSearch && !home ? "right-12" : "right-0"}`}>{action}</div> : null}
        </div>) : null}

        {/* Դատարկ վերնագիր՝ էջը իր h1-ն ինքն է նկարում (օր.՝ նկարով գլխանկար)։ */}
        {title === "" ? null : <h1 className={`w-full font-regular text-balance max-w-[860px] ${titleSize(title)}`}>
            <PageTitle title={title} ornate={ornate}/>
        </h1>}
        {eyebrow ? <p className="m-0 text-[0.5rem] font-noto tracking-[1.6px] text-gold min-[960px]:text-[0.8125rem]">
            {eyebrow}
        </p> : null}
        {description && (
            <p className="mt-[14px] mb-0 max-w-[650px] text-[0.9375rem] leading-[1.4375rem] text-muted min-[960px]:text-[1rem] min-[960px]:leading-[1.625rem]">
                {description}
            </p>)}
        {children}
    </header>);
}

// Ինչ է անում այս ֆայլը. էջի ընդհանուր շրջանակը (PageShell՝ լայնություն, հեռավորություններ, ներքևի ստորագիր), վերնագիրը «← Հետ»-ով
// և որոնման կոճակը։ Կանչում են գրեթե բոլոր էջերը (app/routes/*)։
