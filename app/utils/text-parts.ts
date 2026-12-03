/** Տեքստը՝ մասերի. «- » կամ «• »-ով սկսվող իրար հաջորդող տողերը ցուցակ են, մնացածը՝ պարբերություն։ */
export type TextPart = { kind: "text"; text: string } | { kind: "list"; items: string[] };

export function textParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  for (const line of text.split("\n")) {
    const item = /^\s*[-•]\s+(.*)$/u.exec(line);
    const last = parts.at(-1);
    if (item) {
      if (last?.kind === "list") last.items.push(item[1].trim());
      else parts.push({ kind: "list", items: [item[1].trim()] });
    } else if (last?.kind === "text") last.text += `\n${line}`;
    else parts.push({ kind: "text", text: line });
  }
  return parts.map((part) => (part.kind === "text" ? { kind: "text" as const, text: part.text.trim() } : part)).filter((part) => part.kind === "list" || part.text);
}
