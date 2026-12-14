// /place հարցաշարի մուտքի կետ. մասերը՝ app/data/place-intake/ թղթապանակում (`model`, `location`, `questions`, `continue`, `review`)։
export { addServant, setAccessPart } from "../utils/place-answers";
export { type Submission, readSubmission } from "./place-intake/model.server";
export { pointFromText, regionFor, knownSettlementRegion, resolvePlaceRegion } from "./place-intake/location.server";
export { startPlace, teamSummary } from "./place-intake/questions.server";
export { continuePlace } from "./place-intake/continue.server";
export { answerPlaceCallback } from "./place-intake/review.server";

// Ինչ է անում այս ֆայլը. մեկ տեղից տալիս է բոտի /place հարցաշարը (ընթերցողը սրբավայր է ուղարկում քարտեզի համար)։
// Կանչում են app/data/telegram-bot-replies.server.ts, app/data/place-web.server.ts և թեստերը։
