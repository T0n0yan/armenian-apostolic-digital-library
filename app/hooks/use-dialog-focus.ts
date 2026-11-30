import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex="0"], [contenteditable="true"]';

/**
 * Պատուհանի ստեղնաշար և screen reader (TalkBack, VoiceOver).
 * - բացվելիս focus-ը մտնում է պատուհան (`container`-ը պետք է ունենա `tabIndex={-1}`);
 * - Tab/Shift+Tab-ը մնում է ներսում, հետևի էջը չի հասանելի;
 * - Esc-ը կանչում է `onEscape`-ը (եթե տրված է);
 * - փակվելիս focus-ը վերադառնում է այն կոճակին, որից բացվել էր։
 * Մատով օգտագործողի համար ոչինչ չի փոխվում։
 */
export function useDialogFocus(container: RefObject<HTMLElement | null>, active: boolean, onEscape?: () => void) {
  const escape = useRef(onEscape);
  escape.current = onEscape;

  useEffect(() => {
    if (!active) return;
    const element = container.current;
    if (!element) return;
    const previous = document.activeElement as HTMLElement | null;
    const controls = () => Array.from(element.querySelectorAll<HTMLElement>(FOCUSABLE))
      .filter((item) => item.tabIndex >= 0 && item.getClientRects().length > 0);
    if (!element.contains(document.activeElement)) element.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && escape.current && !event.defaultPrevented) {
        event.preventDefault();
        escape.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = controls();
      const first = items[0], last = items.at(-1);
      if (!first || !last) { event.preventDefault(); element.focus(); return; }
      const inside = element.contains(document.activeElement) && document.activeElement !== element;
      if (event.shiftKey && (!inside || document.activeElement === first)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (!inside || document.activeElement === last)) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [active, container]);
}
