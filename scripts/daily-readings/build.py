"""Օրվա ընթերցումների բազայի սկզբնական տվյալները (migration) մի քանի տարվա համար։

Աշխատեցնել՝  python3 -I scripts/daily-readings/build.py <փաթեթի պանակ> <առաջին տարի> <վերջին տարի> > migrations/NNNN_….sql
Փաթեթը՝ armenian-lectionary 3.0.0 (PyPI, Apache-2.0, հեղ. Andy Ylitalo), բացված պանակում։ Ինտերնետ պետք չէ։
Նշումները (որտեղ աղբյուրները տարբերվում են)՝ notes.json՝ նույն պանակում։
"""
import datetime, json, os, sys

BOOKS = {
    "GEN": "Ծննդոց", "EXO": "Ելք", "LEV": "Ղևտական", "NUM": "Թվեր", "DEU": "Երկրորդ Օրենք", "JOS": "Հեսու",
    "1SA": "Ա Թագավորությունների", "2SA": "Բ Թագավորությունների", "1KI": "Գ Թագավորությունների", "2KI": "Դ Թագավորությունների",
    "2CH": "Բ Մնացորդաց", "EST": "Եսթեր", "JDT": "Հուդիթ", "2MA": "Բ Մակաբայեցիներ", "JOB": "Հոբ", "PRO": "Առակներ",
    "ECC": "Ժողովող", "SNG": "Երգ Երգոց", "WIS": "Իմաստություն Սողոմոնի", "ISA": "Եսայի", "JER": "Երեմիա", "BAR": "Բարուք",
    "LAM": "Ողբ Երեմիայի", "EZK": "Եզեկիել", "DAN": "Դանիել", "HOS": "Օսեե", "JOL": "Հովել", "AMO": "Ամոս", "OBA": "Աբդիու",
    "JON": "Հովնան", "MIC": "Միքիա", "NAM": "Նավում", "HAB": "Ամբակում", "ZEP": "Սոփոնիա", "HAG": "Անգե", "ZEC": "Զաքարիա",
    "MAL": "Մաղաքիա", "MAT": "Ավետարան ըստ Մատթեոսի", "MRK": "Ավետարան ըստ Մարկոսի", "LUK": "Ավետարան ըստ Ղուկասի",
    "JHN": "Ավետարան ըստ Հովհաննեսի", "ACT": "Գործք Առաքելոց", "ROM": "Հռոմեացիներին", "1CO": "Ա Կորնթացիներին",
    "2CO": "Բ Կորնթացիներին", "GAL": "Գաղատացիներին", "EPH": "Եփեսացիներին", "PHP": "Փիլիպպեցիներին", "COL": "Կողոսացիներին",
    "1TH": "Ա Թեսաղոնիկեցիներին", "2TH": "Բ Թեսաղոնիկեցիներին", "1TI": "Ա Տիմոթեոսին", "2TI": "Բ Տիմոթեոսին", "TIT": "Տիտոսին",
    "HEB": "Եբրայեցիներին", "JAS": "Հակոբոս", "1PE": "Ա Պետրոս", "2PE": "Բ Պետրոս", "1JN": "Ա Հովհաննես", "2JN": "Բ Հովհաննես",
    "3JN": "Գ Հովհաննես", "JUD": "Հուդա",
}
SERVICES = {
    "midday": "Ճաշու ժամ", "morning": "Առավոտյան ժամ", "evening": "Երեկոյան ժամ", "night": "Գիշերային ժամ",
    "lamplighting": "Ճրագալույց", "prefeast": "Նախատոնակ", "blessing_of_water": "Ջրօրհնեք",
    "absolution_of_penitents": "Արձակումն ապաշխարողաց", "washing_of_feet": "Ոտնլվա", "crucifixion": "Խաչելության կարգ",
    "burial": "Թաղման կարգ", "blessing_of_grapes": "Խաղողօրհնեք", "elevation_of_the_cross": "Խաչվերացի կարգ",
}
PARTS = {
    "blessing_of_the_fields": "Անդաստան", "dismissal": "Արձակում", "procession": "Թափոր", "requiem": "Հոգեհանգիստ",
    "opening_of_the_doors": "Դռնբացեք",
}


def span(item):
    first, last = (item["start_chapter"], item["start_verse"]), (item["end_chapter"], item["end_verse"])
    if first == last:
        return f"{first[0]}.{first[1]}"
    return f"{first[0]}.{first[1]}-" + (f"{last[1]}" if first[0] == last[0] else f"{last[0]}.{last[1]}")


def reading_line(ref):
    """«Գիրք 8.22-56»՝ Նոր Էջմիածնի համարներով. եթե տոնացույցի համարներն այլ են՝ «… | 8.22-57»։ «*»՝ համարը միայն գրաբարում է։"""
    books = {item["usfm"] for item in ref["alignment"]}
    assert len(books) == 1, ref
    ours = ",".join(span(item) + ("*" if item["numbering"] == "grabar" else "") for item in ref["alignment"])
    printed = ",".join(span(item) for item in ref["ranges"])
    return f"{BOOKS[books.pop()]} {ours}" + ("" if ours.replace("*", "") == printed else f" | {printed}")


def day_text(day):
    """Օրվա ընթերցումները տեքստով. «# ժամերգություն» տողեր և դրանց տակ՝ ընթերցումները (Ճաշու ժամը առաջինն է)։"""
    groups, used = [], set()
    for service in sorted(day["Services"], key=lambda item: item["id"] != "midday"):
        for item in service["items"]:
            part = item["part"]["id"] if item["part"] else None
            label = SERVICES[service["id"]] + (f" · {PARTS[part]}" if part else "")
            if item["type"] == "reading":
                used.add(item["index"])
                line = reading_line(day["ReadingsRefs"][item["index"]])
            else:
                line = "= " + day["NonScriptureReadings"][item["index"]]["name"]
            if not groups or groups[-1][0] != label:
                groups.append((label, []))
            if line not in groups[-1][1]:
                groups[-1][1].append(line)
    assert used == set(range(len(day["ReadingsRefs"]))), day["Date"]
    return "\n".join("\n".join([f"# {label}", *lines]) for label, lines in groups)


def main():
    package, first, last = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    sys.path.insert(0, package)
    from armenian_lectionary import compute_armenian_lectionary

    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "notes.json"), encoding="utf-8") as file:
        notes = json.load(file)
    # «;»-ը՝ char(59), որ migration-ը հրամանների բաժանող գործիքները տողի մեջտեղից չկիսեն։
    quote = lambda value: "'" + value.replace("'", "''").replace(";", "'||char(59)||'") + "'"
    rows, day = [], datetime.date(first, 1, 1)
    while day.year <= last:
        entry = compute_armenian_lectionary(day, language="hy")
        iso = day.isoformat()
        rows.append(f"({quote(iso)},{quote(entry['Liturgical Day'])},{quote(day_text(entry))},{quote(notes.get(iso, ''))})")
        day += datetime.timedelta(days=1)
    for start in range(0, len(rows), 60):
        print("INSERT OR IGNORE INTO daily_readings (day, name, readings, note) VALUES\n" + ",\n".join(rows[start:start + 60]) + ";")


if __name__ == "__main__":
    main()

# Ինչ է անում այս ֆայլը. հաշվում է տարիների օրվա ընթերցումները և տպում SQL՝ `daily_readings` աղյուսակի համար։
# Աշխատեցնում է AI չատը, երբ պետք է նոր տարիներ ավելացնել (docs/ARCHITECTURE.md «Օրվա ընթերցումների բոտը»)։
