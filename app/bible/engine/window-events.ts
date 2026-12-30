// Պատուհանի չափը և ստեղնաշարը 3D գրքի համար
type Actions = { fit: () => void; turn: (dir: number) => void; up: () => void };

export function listenWindow({ fit, turn, up }: Actions) {
  let timer = 0;
  const onResize = () => {
    clearTimeout(timer);
    timer = window.setTimeout(fit, 60);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") turn(1);
    if (event.key === "ArrowLeft") turn(-1);
    if (event.key === "Escape") up();
  };
  addEventListener("resize", onResize);
  addEventListener("keydown", onKey);
  return () => {
    removeEventListener("resize", onResize);
    removeEventListener("keydown", onKey);
    clearTimeout(timer);
  };
}

// Ինչ է անում այս ֆայլը. լսում է էկրանի պտտվելը և սլաքները, Esc-ը։ Կանչում է book.ts-ը։
