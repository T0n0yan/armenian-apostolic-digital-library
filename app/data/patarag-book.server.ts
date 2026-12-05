// Պատարագամատույցի տեքստը (միայն սերվերում, որ JSON-ը չընկնի բրաուզերի bundle-ի մեջ)։
// Թարմացնել՝ node scripts/build-pataragamatuyc.mjs
import book from "./patarag-book.json";
import type { PataragBook } from "../utils/patarag-book";

export const getPataragBook = () => book as PataragBook;
