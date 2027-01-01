// «Կարգեր և վարքեր»-ի որոնման բառապաշարը. ինչպես են մարդիկ գրում կյանքից («ինչ հագնել», «հայրս մահացավ»)։
// Սա բովանդակություն չէ, ցույց չի տրվում, միայն օգնում է գտնել ճիշտ էջը։ Բանալին՝ էջի հասցեն
// (`/church/<ուղեցույց>`, `/church/<ուղեցույց>#<բլոկ>`, `/church/etiquette/<թեմա>`)։
// «Ի՞նչ անել, երբ…»-ի բառերը իրենց տվյալների մեջ են (`situations.ts`)։

export type SearchWords = { aliases?: string[]; questions?: string[] };

export const CHURCH_ALIASES: Record<string, SearchWords> = {
  // «Վարք եկեղեցում»
  "/church/etiquette": { aliases: ["վարք եկեղեցում", "վարվելակարգ", "ինչպես իրեն պահել եկեղեցում", "կանոններ եկեղեցում"] },
  "/church/etiquette/entrance": {
    aliases: ["մուտք", "ելք", "մտնել եկեղեցի", "դուրս գալ եկեղեցուց", "խաչակնքվել", "հեռախոս եկեղեցում", "xachaknqvel"],
    questions: ["ինչպես մտնել եկեղեցի", "ինչպես դուրս գալ եկեղեցուց"],
  },
  "/church/etiquette/appearance": {
    aliases: ["ինչ հագնել", "հագուստ", "գլխաշոր", "շալվար", "կարճ շոր", "կարճ շրջազգեստ", "դիմահարդարում", "շպար", "glxashor", "hagust"],
    questions: ["ինչ հագնեմ եկեղեցի", "կարելի է շալվարով", "կարելի է առանց գլխաշորի", "պարտադիր է գլխաշորը", "կարելի է շպարով"],
  },
  "/church/etiquette/candles": {
    aliases: ["մոմ", "մոմեր", "մոմ վառել", "մոմավառություն", "մոմ դնել", "mom", "mom varel"],
    questions: ["մոմ որտեղ դնեմ", "ինչպես վառել մոմը", "քանի մոմ վառել", "ում համար մոմ վառել", "ինչ ասել մոմ վառելիս"],
  },
  "/church/etiquette/liturgy": {
    aliases: ["պատարագին", "կանգնել պատարագին", "ծնկի գալ", "նստել եկեղեցում", "հաղորդվել", "patarag"],
    questions: ["երբ կանգնել պատարագի ժամանակ", "կարելի է նստել պատարագին", "ինչպես հաղորդվել", "կարելի է ուշանալ պատարագից"],
  },
  "/church/etiquette/holy": {
    aliases: ["համբուրել խաչը", "սրբապատկեր համբուրել", "սրբություններ", "մասունք", "նշխար տուն տանել"],
    questions: ["ինչպես համբուրել խաչը", "ինչ անել նշխարի հետ"],
  },
  "/church/etiquette/clergy": {
    aliases: ["դիմել քահանային", "տերտեր", "տեր հայր", "համբուրել քահանայի ձեռքը", "օրհնություն խնդրել", "srbazan", "ter hayr"],
    questions: ["ինչպես դիմել քահանային", "ինչպես դիմել եպիսկոպոսին", "ինչպես խնդրել օրհնություն"],
  },

  // Ուղեցույցներ
  "/church/when": { aliases: ["ինչ անել երբ", "ինչ անել", "կյանքի իրավիճակներ"] },
  "/church/questions": { aliases: ["հարց ու պատասխան", "հաճախ տրվող հարցեր", "հարցեր", "հտհ"] },
  "/church/calendar": {
    aliases: ["տոնացույց", "օրացույց", "տոներ", "պահքի օրեր", "այսօր ինչ տոն է", "ինչ տոն է", "tonacuyc", "oracuyc"],
    questions: ["այսօր ինչ տոն է", "երբ է տոնը", "այսօր պահք է"],
  },
  "/church/sacraments": {
    aliases: ["յոթ խորհուրդներ", "7 խորհուրդ", "խորհուրդներ", "խորհուրդ", "xorhurd"],
    questions: ["ինչ են խորհուրդները", "քանի խորհուրդ կա"],
  },
  "/church/sacraments#baptism": {
    aliases: ["մկրտություն", "կնունք", "կնքել", "մկրտել", "մկրտվել", "mkrtutyun", "knunq"],
    questions: ["ինչպես է կատարվում մկրտությունը", "ինչ բերել մկրտության"],
  },
  "/church/sacraments#chrismation": { aliases: ["դրոշմ", "մյուռոն", "մյուռոնով օծում", "droshm", "myuron"] },
  "/church/sacraments#penance": { aliases: ["խոստովանություն", "խոստովանվել", "ապաշխարություն", "մեղա", "xostovanutyun"], questions: ["ինչպես խոստովանվել"] },
  "/church/sacraments#communion": { aliases: ["հաղորդություն", "հաղորդվել", "հաղորդ", "haxordutyun", "haghordutyun"], questions: ["ինչպես հաղորդվել"] },
  "/church/sacraments#matrimony": { aliases: ["պսակ", "պսակադրություն", "պսակվել", "ամուսնություն", "հարսանիք", "psak"], questions: ["ինչպես է կատարվում պսակը"] },
  // Երկար էջի մասը՝ «էջ:վերնագիր» բանալիով
  // Հարց 3. թաքցված է մինչև տիրոջ պատասխանը (docs/content/priest-questions-2026-12-27.md)
  // "/church/sacraments/matrimony:Ե՞րբ է Եկեղեցին լուծում պսակը": { aliases: ["պսակի լուծում", "պսակալուծություն", "ամուսնալուծություն", "ապահարզան", "բաժանվել"], questions: ["ինչպես լուծել պսակը", "կարելի է բաժանվել"] },
  "/church/sacraments#anointing-of-the-sick": { aliases: ["կարգ հիվանդաց", "հիվանդի օծում", "հիվանդ", "հիվանդության ժամանակ"], questions: ["ինչ անել երբ հարազատը հիվանդ է"] },
  "/church/sacraments#ordination": { aliases: ["ձեռնադրություն", "քահանա դառնալ", "ձեռնադրել"], questions: ["ինչպես են քահանա դառնում"] },
  "/church/remembrance": {
    aliases: ["թաղում", "հիշատակության օրեր", "մահ", "հանգուցյալ", "հուղարկավորություն", "taxum"],
    questions: ["ինչ օրեր են նշում մահից հետո"],
  },
  "/church/remembrance#funeral": { aliases: ["թաղման կարգ", "թաղում", "թաղել", "հուղարկավորություն", "յուղարկավորություն"], questions: ["ինչպես է կատարվում թաղումը"] },
  "/church/remembrance#aygots": { aliases: ["այգուց", "թաղման հաջորդ օրը", "aygoc"] },
  "/church/remembrance#seventh-day": { aliases: ["յոթնօրեք", "յոթը", "յոթերորդ օր", "7 օր", "yotnoreq"], questions: ["երբ է յոթը"] },
  "/church/remembrance#fortieth-day": {
    aliases: ["քառասունք", "քառասունքը", "40 օր", "քառասուներորդ օր", "qarasunq"],
    questions: ["երբ է քառասունքը", "ինչ անել քառասունքին"],
  },
  "/church/remembrance#anniversary": { aliases: ["տարելից", "տարի", "մեկ տարի մահից հետո", "tarelic"], questions: ["ինչ անել տարելիցին"] },
  "/church/remembrance#requiem": { aliases: ["հոգեհանգիստ", "հոգեհանգստյան կարգ", "հոգեհանգիստ պատվիրել", "hogehangist"], questions: ["ինչպես պատվիրել հոգեհանգիստ"] },
  "/church/rites": { aliases: ["օրհնության կարգեր", "օրհնություն", "օրհնել"] },
  "/church/rites#matagh": { aliases: ["մատաղ", "մատաղ անել", "մատաղի միս", "matagh", "matax"], questions: ["ինչպես անել մատաղ"] },
  "/church/rites#blessing-of-water": { aliases: ["ջրօրհնեք", "ջուր օրհնել", "օրհնած ջուր", "jrorhneq"] },
  "/church/rites#blessing-of-grapes": { aliases: ["խաղողօրհնեք", "խաղող օրհնել", "xaxoxorhneq"] },
  "/church/rites#blessing-of-pomegranates": { aliases: ["նռնօրհնեք", "նռան օրհնություն", "նուռ օրհնել", "օրհնված նուռ", "nrnorhneq"] },
  "/church/rites#new-year": { aliases: ["կաղանդ", "տարեմուտ", "ամանոր", "նոր տարի", "հունվարի 1", "kaghand", "amanor", "nor tari"] },
  "/church/hours": { aliases: ["ժամերգություններ", "ժամերգություն", "ժամեր", "jamergutyun"] },
  "/church/hours#morning": { aliases: ["առավոտյան ժամ", "առավոտյան ժամերգություն"] },
  "/church/hours#evening": { aliases: ["երեկոյան ժամ", "երեկոյան ժամերգություն"] },
  "/church/feasts": { aliases: ["տոներ", "տոն", "տաղավար տոներ", "տերունական տոներ", "hishatakutyun"] },
  "/church/feasts#major-feasts": { aliases: ["տաղավար", "հինգ տաղավար", "մեծ տոներ"] },
  "/church/feasts#saints": { aliases: ["սրբերի տոներ", "սրբեր", "անվան օր"] },
  "/church/fasting": {
    aliases: ["պահք", "ծոմ", "ծոմապահություն", "պահել", "pahq", "post"],
    questions: ["ինչ չեն ուտում պահքին", "ինչ կարելի է ուտել պահքին"],
  },
  "/church/fasting#what": { aliases: ["պահք", "պահքը", "ինչ է պահքը", "pahq"], questions: ["ինչ չենք ուտում", "ինչ է պահքը"] },
  "/church/fasting#weekly": { aliases: ["չորեքշաբթի", "ուրբաթ", "շաբաթական պահք"], questions: ["ինչու ենք պահում չորեքշաբթի և ուրբաթ"] },
  "/church/fasting#great-lent": { aliases: ["մեծ պահք", "քառասնորդական պահք", "mec pahq"], questions: ["երբ է մեծ պահքը"] },
  "/church/fasting#fasting-weeks": { aliases: ["շաբաթապահք", "շաբաթապահքեր"] },
  "/church/fasting#aradjavorats": { aliases: ["առաջավորաց պահք", "առաջավորաց", "aradjavorac"] },
  "/church/fasting#exceptions": { aliases: ["ով կարող է չպահել", "հղի", "հիվանդ պահք", "երեխաներ պահք"], questions: ["հղի կինը պետք է պահք պահի", "կարելի է չպահել պահքը"] },
  "/church/creed": { aliases: ["հավատո հանգանակ", "հավատամք", "դավանանք", "ինչին ենք հավատում", "havatamq"] },
  "/church/creed#trinity": { aliases: ["սուրբ երրորդություն", "երրորդություն", "հայր որդի սուրբ հոգի"] },
  "/church/creed#councils": { aliases: ["տիեզերական ժողովներ", "ժողովներ", "նիկիա", "եփեսոս"] },
  "/church/clergy": {
    aliases: ["հոգևորականներ", "աստիճաններ", "հոգևոր աստիճաններ", "կոչումներ"],
    questions: ["ինչ տարբերություն կա քահանայի և վարդապետի միջև"],
  },
  "/church/clergy#priest": { aliases: ["քահանա", "տերտեր", "տեր հայր", "kahana"] },
  "/church/clergy#bishop": { aliases: ["եպիսկոպոս", "սրբազան", "srbazan"] },
  "/church/clergy#catholicos": { aliases: ["կաթողիկոս", "վեհափառ", "katoxikos"] },
  "/church/clergy#titles": { aliases: ["վարդապետ", "հայր սուրբ", "vardapet"] },
  "/church/clergy#deacon": { aliases: ["սարկավագ", "sarkavag"] },
  "/church/symbols": { aliases: ["եկեղեցական սպասք", "սպասք", "իրեր եկեղեցում", "սուրբ գեղարդ", "գեղարդ", "աստվածամուխ գեղարդ", "տապանակ", "խնկաման"] },
  "/church/symbols#censer": { aliases: ["բուրվառ", "խունկ", "burvar", "xunk"] },
  "/church/symbols#icon": { aliases: ["սրբապատկեր", "իկոնա", "նկար"] },
  "/church/symbols#cross": { aliases: ["խաչ", "xach"] },
  "/church/structure": { aliases: ["եկեղեցու կառույց", "եկեղեցու մասեր", "սեղան", "բեմ", "գավիթ"], questions: ["ինչից է բաղկացած եկեղեցին"] },
  "/church/liturgy": { aliases: ["պատարագ", "սուրբ պատարագ", "patarag"], questions: ["ինչ է պատարագը", "ինչ է կատարվում պատարագին"] },
};

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի որոնման հոմանիշներն ու հարցերը ըստ էջի. կարդում է church-docs.ts-ը (որոնում)։
