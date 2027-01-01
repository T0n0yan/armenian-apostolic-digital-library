import type { MouseEvent } from "react";
import { NavLink, type NavLinkProps } from "react-router";
import { loadSearchBody, openSearch } from "./open-search";

/**
 * Որոնման հղում. սեղմելիս որոնումը բացվում է նույն էջի վրա, իսկ եթե պատուհանը դեռ պատրաստ չէ (կամ բացում են
 * նոր ներդիրում), աշխատում է սովորական /search հասցեն։
 */
export function SearchLink({ query = "", onClick, ...props }: Omit<NavLinkProps, "to"> & { query?: string; to?: string }) {
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!(event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) && openSearch(query)) event.preventDefault();
    onClick?.(event);
  };
  return <NavLink {...props} to={query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search"} onClick={open} onPointerEnter={() => void loadSearchBody()} onTouchStart={() => void loadSearchBody()} />;
}

// Ինչ է անում այս ֆայլը. որոնում բացող հղումը. կանչում են գլխավորը, մենյուն, Կարգերը, բաժինները, պահվածները և սխալի էջը։
