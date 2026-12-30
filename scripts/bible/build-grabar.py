"""1895 թ. Գրաբար Աստվածաշունչը arak29.org-ի էջերից դարձնում է app/assets/bible/grabar-1895/*.json և գլուխների ցանկ։

Աշխատեցնել՝ python3 -I scripts/bible/build-grabar.py <էջերի թղթապանակ>
Բառերը չեն փոխվում։ Փոխվում են միայն նշանների գրությունը (: → ։, ` → ՝) և հանվում են ծանոթագրությունների համարները։
"""
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "app/assets/bible/grabar-1895"
# arak29-ի կոդը → մեր կոդը (USFM)
BOOKS = dict(pair.split("=") for pair in """
Gen=GEN Ex=EXO Lev=LEV Num=NUM Deut=DEU Josh=JOS Judg=JDG Ruth=RUT 1Kings=1SA 2Kings=2SA 3Kings=1KI 4Kings=2KI 1Chron=1CH 2Chron=2CH
Esther=ESG Ezra=EZR Neh=NEH Job=JOB Ps=PSA Prov=PRO Eccles=ECC Song=SNG Is=ISA Jer=JER Lam=LAM Ezek=EZK Dan=DAG Hos=HOS Joel=JOL Amos=AMO
Obad=OBA Jon=JON Mic=MIC Nahum=NAM Hab=HAB Zeph=ZEP Hag=HAG Zech=ZEC Mal=MAL Tob=TOB Judith=JDT 1Esdras=1ES Wis=WIS Sir=SIR Bar=BAR
1Mac=1MA 2Mac=2MA 3Mac=3MA Mt=MAT Mk=MRK Lk=LUK Jn=JHN Acts=ACT Rom=ROM 1Cor=1CO 2Cor=2CO Gal=GAL Eph=EPH Phil=PHP Col=COL 1Thess=1TH
2Thess=2TH 1Tim=1TI 2Tim=2TI Tit=TIT Philem=PHM Heb=HEB Jas=JAS 1Pet=1PE 2Pet=2PE 1Jn=1JN 2Jn=2JN 3Jn=3JN Jude=JUD Rev=REV
""".split())
ROW = re.compile(r"<tr><td width='50%' bgcolor='[^']+'[^>]*>(.*?)</td>", re.S)
VERSE = re.compile(r"\s*<a name=[^>]*></a>\s*<b>([^<]*)</b>(.*)", re.S)


def clean(raw: str) -> str:
    text = re.sub(r"<sup>.*?</sup>", "", raw, flags=re.S)
    # Բառի բացատրությունը title-ում է և կարող է «>» պարունակել, դրա համար հղումը հանում ենք ամբողջությամբ
    text = re.sub(r"<a [^>]*?title='[^']*'[^>]*>|<a [^>]*>", "", text, flags=re.S)
    text = html.unescape(re.sub(r"<[^>]+>", " ", text.replace("</a>", "")))
    text = re.sub(r"\$\d+\$", "", text)  # կորած ծանոթագրության համար (Առակներ 9)
    text = text.replace("``", "").replace("`", "՝").replace(":", "։")
    return re.sub(r"\s+", " ", text).strip()


def read_chapter(path: pathlib.Path) -> list[list[str]]:
    verses = []
    for cell in ROW.findall(path.read_text("utf8")):
        found = VERSE.match(cell)
        if not found:
            continue
        label = found[1].split(":")[-1]
        text = clean(found[2])
        if not text or "missing" in text:
            continue
        # Սաղմոս 73. վերնագիրը և 1-ին համարը մեկ տողում են, համարը՝ բառին կպած
        glued = re.match(r"(.+[։.]) (\d+)(?=[Ա-Ֆ])(.+)", text)
        if glued:
            verses += [["", glued[1]], [glued[2], glued[3]]]
        else:
            verses.append(["" if label == "0" else label, text])
    return verses


def main() -> None:
    source = pathlib.Path(sys.argv[1])
    order = [name[1:] for name in (source.parent / "list.txt").read_text().split() if "Footnotes" not in name]
    fixes = json.loads((ROOT / "scripts/bible/grabar-fixes.json").read_text("utf8"))
    books: dict[str, list] = {}
    labels: dict[str, list[str]] = {}
    for name in order:
        book, chapter = name.split("_", 1)
        verses = read_chapter(source / f"t{name}.htm")
        if not verses:
            print("չկա", name)
            continue
        code, label = BOOKS[book], chapter.replace("_1", "-2")
        fixed = []
        for number, text in verses:
            fix = fixes.get(f"{code} {label}:{number}")
            if not fix:
                fixed.append([number, text])
                continue
            assert text.count(fix["from"]) == 1, (code, label, number, text)
            if "split" in fix:  # երկու համար մեկ տողում
                first, second = text.split(fix["from"])
                fixed += [[number, first], [fix["split"], second]]
            else:
                fixed.append([number, text.replace(fix["from"], fix["to"])])
        books.setdefault(code, []).append(fixed)
        labels.setdefault(code, []).append(label)
    OUT.mkdir(parents=True, exist_ok=True)
    for code, chapters in books.items():
        (OUT / f"{code}.json").write_text(json.dumps(chapters, ensure_ascii=False, separators=(",", ":")) + "\n", "utf8")
    counts = {code: len(names) if names == [str(i + 1) for i in range(len(names))] else names for code, names in labels.items()}
    (ROOT / "app/bible/chapters-grabar-1895.json").write_text(json.dumps(counts, ensure_ascii=False) + "\n", "utf8")
    print(len(books), "գիրք,", sum(map(len, books.values())), "գլուխ,", sum(len(c) for b in books.values() for c in b), "համար")


main()

# Ինչ է անում այս ֆայլը. ստեղծում է գրաբար տեքստի ֆայլերը։ Աշխատեցնում են ձեռքով, երբ աղբյուրը կամ grabar-fixes.json-ը փոխվում է։
