type Rgb = [number, number, number];

export const rgb = (hex: string): Rgb => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as Rgb;
const hexOf = (color: number[]) => `#${color.map((part) => Math.round(Math.min(1, Math.max(0, part)) * 255).toString(16).padStart(2, "0")).join("")}`;

export function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** Ընթեռնելի տեքստի գույնը տվյալ ֆոնի վրա։ */
export const inkOn = (hex: string) => (contrast(hex, "#ffffff") >= contrast(hex, "#1b1510") ? "#ffffff" : "#1b1510");

/** Գույնի երանգը պտտել աստիճաններով, առանց պայծառությունը փոխելու։ */
export function shiftHue(hex: string, degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const [r, g, b] = rgb(hex);
  return hexOf([
    r * (0.213 + cos * 0.787 - sin * 0.213) + g * (0.715 - cos * 0.715 - sin * 0.715) + b * (0.072 - cos * 0.072 + sin * 0.928),
    r * (0.213 - cos * 0.213 + sin * 0.143) + g * (0.715 + cos * 0.285 + sin * 0.14) + b * (0.072 - cos * 0.072 - sin * 0.283),
    r * (0.213 - cos * 0.213 - sin * 0.787) + g * (0.715 - cos * 0.715 + sin * 0.715) + b * (0.072 + cos * 0.928 + sin * 0.072),
  ]);
}

/** Ներկերից այն, որն ամենաշատն է տարբերվում ֆոներից. `turn`-ը հարևան սլայդերին տարբեր գույն է տալիս։ */
export function farthest(paints: string[], from: readonly string[], turn: number) {
  const away = (paint: string) => Math.min(...from.map((other) => Math.hypot(...rgb(paint).map((part, at) => part - rgb(other)[at]))));
  const ranked = [...paints].sort((a, b) => away(b) - away(a)).slice(0, 4);
  return ranked[turn % ranked.length];
}

// Ինչ է անում այս ֆայլը. v3-ի գույների հաշվարկները (տեքստի գույն ֆոնի վրա, երանգ, տարբերվող ներկ)։
