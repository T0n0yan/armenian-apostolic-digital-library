/**
 * Աստղը տեքստի մեջ է (փոքր դատարկ <span>, աստղը՝ CSS-ով), որ բառից հետո իրական տեղ զբաղեցնի։
 * Դրա համար տեքստի հանգույցը կիսում ենք և հիշում ամեն կիսումը։ Ամեն նոր որոնումից առաջ
 * և երբ React-ը փոխում է տեքստը, ամեն ինչ վերադարձնում ենք նախկին տեսքին (restoreStars)։
 */
export type Split = { first: Text; rest: Text; star: HTMLElement; firstData: string };

const STAR = "data-glossary-star";
const ours = (node: Node) => node instanceof Element && node.hasAttribute(STAR);

/** Միայն արտաքին .reading-body-ները (ներսինը արդեն մեջն է)։ */
export function outerBodies() {
  return [...document.querySelectorAll(".reading-body")].filter((body) => !body.parentElement?.closest(".reading-body"));
}

/** Աստղ է դնում node-ի `at` կետում։ */
export function insertStar(node: Text, at: number, splits: Split[]) {
  if (!node.parentNode) return;
  const rest = node.splitText(at);
  const star = document.createElement("span");
  star.className = "glossary-star";
  star.setAttribute(STAR, "");
  star.setAttribute("aria-hidden", "true");
  star.setAttribute("data-highlight-skip", "");
  node.parentNode.insertBefore(star, rest);
  splits.push({ first: node, rest, star, firstData: node.data });
}

/** Հանում է աստղերը և միացնում կիսված տեքստը։ Եթե React-ը արդեն փոխել է տեքստը, մեր մնացած կտորը ավելորդ է՝ ջնջում ենք։ */
export function restoreStars(splits: Split[]) {
  for (const split of splits.reverse()) {
    split.star.remove();
    if (!split.rest.parentNode) continue;
    // React-ի համար first-ը ամբողջ տեքստն է. եթե նա այն չի փոխել, մնացածը հետ ենք կպցնում։
    if (split.first.data === split.firstData) split.first.data += split.rest.data;
    split.rest.remove();
  }
  splits.length = 0;
}

/** Փոփոխությունը կարդալու տեքստի՞ մեջ է (կամ ավելացնում/հանում է այդպիսի տեքստ)։ Մեր աստղերը չեն հաշվվում։ */
export function touchesReading(record: MutationRecord) {
  const nodes = [...record.addedNodes, ...record.removedNodes];
  if (nodes.length && nodes.every(ours)) return false;
  const target = record.target instanceof Element ? record.target : record.target.parentElement;
  if (target?.closest(".reading-body")) return true;
  return nodes.some((node) => node instanceof Element && (node.matches(".reading-body") || node.querySelector(".reading-body") !== null));
}

// Ինչ է անում այս ֆայլը. բառարանի աստղիկները տեքստի մեջ՝ դնել և հանել առանց React-ի տեքստը փչացնելու. կանչում է glossary-layer.tsx-ը։
