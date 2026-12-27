import { clean, isGuideSection, isGuideSlug, isStatus, LIMIT, normalizeGuideBody, normalizeSources, parseJson, type GuideKind, type GuideSection, type GuideStatus } from "./guides";

/** Ադմինի ձևից՝ ստուգված արժեքներ (null՝ եթե ինչ-որ բան սխալ է)։ */
export function guideInput(form: { get(name: string): unknown }) {
  const slug = form.get("slug"), title = clean(form.get("title"), LIMIT.title);
  if (!isGuideSlug(slug) || !title) return null;
  const status = form.get("status");
  const link = clean(form.get("link"), LIMIT.line);
  return {
    slug,
    title,
    description: clean(form.get("description"), LIMIT.line),
    summary: clean(form.get("summary"), LIMIT.text),
    kind: (form.get("kind") === "link" ? "link" : "guide") as GuideKind,
    link: link.startsWith("/") ? link : "",
    icon: clean(form.get("icon"), 40),
    body: normalizeGuideBody(parseJson(String(form.get("body") ?? ""))),
    sources: normalizeSources(String(form.get("sources") ?? "")),
    status: isStatus(status) ? status : "draft" as GuideStatus,
    verifiedBy: clean(form.get("verifiedBy"), LIMIT.line),
    sort: Math.max(0, Math.min(9999, Math.round(Number(form.get("sort")) || 0))),
    section: (isGuideSection(form.get("section")) ? form.get("section") : "know") as GuideSection,
  };
}
export type GuideInput = NonNullable<ReturnType<typeof guideInput>>;

// Ինչ է անում այս ֆայլը. ադմինի ուղեցույցի ձևի արժեքները ստուգում և մաքրում է. կանչում են admin-guide.tsx-ը և guides.server.ts-ը։
