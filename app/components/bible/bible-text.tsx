import { Link } from "react-router";
import { bookById, booksOf, TESTAMENTS, type Testament } from "../../bible/books";
import { chapterLabels, chapterName, INCOMPLETE, INCOMPLETE_NOTE } from "../../bible/chapters";
import type { Verse } from "../../bible/engine/pages-text";
import { neighborChapter, type Place, placePath } from "../../bible/place";

const Books = ({ testament }: { testament: Testament }) => (
  <section>
    <h2>{TESTAMENTS[testament]}</h2>
    <ul>{booksOf(testament).map((book) => <li key={book.id}><Link to={placePath({ kind: "book", id: book.id })}>{book.name}</Link></li>)}</ul>
  </section>
);

/** Նույն էջը սովորական տեքստով. ընթերցող ծրագրերի, որոնիչների և 3D չունեցող սարքերի համար։ */
export function BibleText({ place, verses }: { place: Place; verses: Verse[] | null }) {
  if (place.kind === "closed") return <><h1>Աստվածաշունչ</h1><Books testament="new" /><Books testament="old" /></>;
  if (place.kind === "index") return <><h1>Աստվածաշունչ</h1><Books testament={place.testament} /></>;
  const book = bookById(place.id);
  const labels = chapterLabels(place.id);
  if (place.kind === "book") {
    return (
      <>
        <h1>{book?.name}</h1>
        <ul>{labels.map((label, chapter) => <li key={label}><Link to={placePath({ kind: "text", id: place.id, chapter })}>Գլուխ {chapterName(place.id, chapter)}</Link></li>)}</ul>
        {INCOMPLETE.has(place.id) && <p>{INCOMPLETE_NOTE}</p>}
        <Link to={placePath({ kind: "index", testament: book?.testament ?? "new" })}>Բոլոր գրքերը</Link>
      </>
    );
  }
  const before = neighborChapter(place, -1);
  const after = neighborChapter(place, 1);
  return (
    <>
      <h1>{book?.name}, գլուխ {chapterName(place.id, place.chapter)}</h1>
      <div lang="xcl">{verses?.map(([label, text], i) => (label ? <p key={i} id={`v${label}`}><sup>{label}</sup> {text}</p> : <p key={i}>{text}</p>))}</div>
      <nav aria-label="Գլուխներ">
        {before && <Link to={placePath(before)}>Նախորդ գլուխը</Link>}
        <Link to={placePath({ kind: "book", id: place.id })}>Բոլոր գլուխները</Link>
        {after && <Link to={placePath(after)}>Հաջորդ գլուխը</Link>}
      </nav>
    </>
  );
}

// Ինչ է անում այս ֆայլը. Աստվածաշնչի էջը սովորական HTML-ով։ Կանչում է routes/bible.tsx-ը։
