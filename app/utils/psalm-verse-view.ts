import { verseLabel } from "./psalm-verses";

type VerseList = Array<{ number: number; text: string }>;

/** Մեկ համարի էջի տվյալը՝ սաղմոսի համարների ցանկից։ null՝ եթե այդպիսի համար չկա։ */
export function verseView(psalm: { psalmPath: string; title: string; verses: VerseList }, number: number) {
  const position = psalm.verses.findIndex((verse) => verse.number === number);
  if (position < 0) return null;
  return {
    path: `${psalm.psalmPath}/${number}`,
    label: verseLabel(psalm.psalmPath, psalm.title, number),
    verse: number,
    text: psalm.verses[position].text,
    previous: psalm.verses[position - 1]?.number ?? null,
    next: psalm.verses[position + 1]?.number ?? null,
  };
}

// Ինչ է անում այս ֆայլը. սաղմոսի մեկ համարի էջի տվյալը (տեքստ, նախորդ, հաջորդ). կանչում է verse.tsx-ը՝ և՛ սերվերում, և՛ բրաուզերում։
