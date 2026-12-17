// Տիրոջ խմբագրումները կոդի մեջ գրված տեքստերի վրա (իրավիճակներ, «Վարք եկեղեցում»)։
// Խմբագրումը պահվում է որպես «ճանապարհ → տեքստ» (օր.՝ "steps.2", "rules.#cross.what"), այնպես որ կոդի
// փոփոխությունները (նոր կանոն, նոր քայլ) չեն խառնում արդեն արված խմբագրումները։

/** Մեկ առարկայի խմբագրումները. ճանապարհ → նոր տեքստ։ "" ցուցակի տողում՝ տողը հանվում է։ */
export type TextEdit = Record<string, string>;
/** Բոլոր խմբագրումները. բանալին՝ "situation:birth", "etiquette:entrance"։ */
export type TextEdits = Record<string, TextEdit>;

/** Դաշտեր, որոնք տեքստ չեն (հասցե, տեսակ, նշան). խմբագրիչում չեն երևում։ */
const SKIP = new Set(["id", "slug", "icon", "kind", "status", "home", "href", "url", "tag", "style", "letter", "sources", "reviewed", "related", "aliases", "check", "topic", "rule", "to", "topics", "image", "thumb"]);

const LABELS: Record<string, string> = {
  title: "Վերնագիր", short: "Կարճ նկարագրություն", description: "Նկարագրություն", summary: "Ամփոփում",
  steps: "Քայլ", prepare: "Պատրաստել", what: "Ինչ", why: "Ինչո՞ւ", text: "Տեքստ", q: "Հարց", a: "Պատասխան",
  more: "Ավելին", rules: "Կանոն", faq: "Հարց-պատասխան", when: "Երբ", intro: "Ներածություն", note: "Նշում",
};

type Node = string | number | boolean | null | undefined | Node[] | { [key: string]: Node } | ((...args: never[]) => unknown);
const isObject = (value: unknown): value is Record<string, Node> => typeof value === "object" && value !== null && !Array.isArray(value);
const join = (path: string, key: string) => (path ? `${path}.${key}` : key);
const segment = (item: Node, index: number) => (isObject(item) && typeof item.id === "string" ? `#${item.id}` : String(index));

export type TextField = { path: string; label: string; value: string; long: boolean; addable?: boolean };

/** Առարկայի բոլոր տեքստային դաշտերը՝ հերթով (ցուցակի վերջում՝ մեկ դատարկ դաշտ նոր տողի համար)։ */
export function textFields(value: unknown, path = "", label = ""): TextField[] {
  if (typeof value === "string") return [{ path, label, value, long: value.length > 70 || value.includes("\n") }];
  if (Array.isArray(value)) {
    const fields = value.flatMap((item: Node, index) => textFields(item, join(path, segment(item, index)), `${label} ${index + 1}`));
    if (value.every((item) => typeof item === "string")) fields.push({ path: join(path, "+"), label: `${label}՝ նոր տող`, value: "", long: false, addable: true });
    return fields;
  }
  if (!isObject(value)) return [];
  return Object.entries(value).flatMap(([key, item]) => SKIP.has(key) ? [] : textFields(item, join(path, key), [label, LABELS[key] ?? key].filter(Boolean).join(" · ")));
}

function childOf(parent: Node, key: string): { get: () => Node; set: (value: Node) => void } | null {
  if (Array.isArray(parent)) {
    const index = key.startsWith("#") ? parent.findIndex((item) => isObject(item) && item.id === key.slice(1)) : Number(key);
    if (key === "+") return { get: () => undefined, set: (value) => { parent.push(value); } };
    if (!(index >= 0 && index < parent.length)) return null;
    return { get: () => parent[index], set: (value) => { parent[index] = value; } };
  }
  if (!isObject(parent) || !(key in parent)) return null;
  return { get: () => parent[key], set: (value) => { parent[key] = value; } };
}

/** Կիրառում է խմբագրումը առարկայի պատճենի վրա (գործառույթները՝ օր. պատկերակը, մնում են)։ */
export function applyTextEdit<T>(item: T, edit: TextEdit | undefined): T {
  if (!edit || !Object.keys(edit).length) return item;
  const copy = cloneTexts(item as Node) as T;
  for (const [path, value] of Object.entries(edit)) {
    const keys = path.split(".").map((key) => key.replace(/^\+\d*$/u, "+"));
    let node: Node = copy as Node;
    for (const key of keys.slice(0, -1)) node = childOf(node, key)?.get() ?? null;
    const target = childOf(node, keys.at(-1)!);
    if (target && (typeof target.get() === "string" || keys.at(-1) === "+")) target.set(value);
  }
  return dropEmptyLines(copy as Node) as T;
}

function cloneTexts(value: Node): Node {
  if (Array.isArray(value)) return value.map(cloneTexts);
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cloneTexts(item)]));
  return value;
}
function dropEmptyLines(value: Node): Node {
  if (Array.isArray(value)) return value.every((item) => typeof item === "string") ? value.filter((item) => item !== "") : value.map(dropEmptyLines);
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, dropEmptyLines(item)]));
  return value;
}

/** Ցուցակի բոլոր առարկաներին՝ իրենց խմբագրումը։ */
export function applyTextEdits<T>(items: readonly T[], edits: TextEdits | undefined, prefix: string, keyOf: (item: T) => string): T[] {
  if (!edits || !Object.keys(edits).length) return [...items];
  return items.map((item) => applyTextEdit(item, edits[`${prefix}${keyOf(item)}`]));
}

// Ինչ է անում այս ֆայլը. կոդի տեքստերի խմբագրումների կիրառումը և խմբագրիչի դաշտերի ցանկը.
// կանչում են admin-text.tsx-ը և «Կարգեր և վարքեր»-ի էջերը (church.tsx, church-guide*.tsx, church-when*.tsx, etiquette*.tsx)։
