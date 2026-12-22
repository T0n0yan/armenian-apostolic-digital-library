const LIST_SIZE = 15;

/** Թվերի ցանկ՝ նույն ոսկեգույն գծերով, ինչ «Սարքեր»-ում։ */
export function BarList({ rows, empty }: { rows: Array<{ key: string; label: string; count: number }>; empty: string }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (total === 0) return <p className="m-0 text-[0.7812rem] text-faint">{empty}</p>;
  return (
    <ul className="m-0 grid list-none gap-1.5 p-0">
      {rows.map((row) => (
        <li key={row.key} className="grid grid-cols-[minmax(0,150px)_1fr_auto] items-center gap-2.5 text-[0.7812rem]">
          <span className="truncate text-ink">{row.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-subtle"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#b07d2e,#e2c27e)]" style={{ width: `${Math.max(3, (row.count / total) * 100)}%` }} /></span>
          <span className="tabular-nums text-muted">{row.count} · {Math.round((row.count / total) * 100)}%</span>
        </li>
      ))}
    </ul>
  );
}

/** Առաջին LIST_SIZE տողերը, մնացածը՝ մեկ «Այլ» տողում։ */
export function topRows(rows: Array<{ key: string; label: string; count: number }>) {
  if (rows.length <= LIST_SIZE) return rows;
  const rest = rows.slice(LIST_SIZE).reduce((sum, row) => sum + row.count, 0);
  return [...rows.slice(0, LIST_SIZE), { key: "__other", label: "Այլ", count: rest }];
}

// Ինչ է անում այս ֆայլը. ադմինի այցելուների ցանկերը (մարզեր, քաղաքներ, երկրներ)՝ ոսկեգույն գծերով և տոկոսներով,
// առաջին 15-ը, մնացածը՝ «Այլ»։ Կանչում է visitor-map.tsx-ը։
