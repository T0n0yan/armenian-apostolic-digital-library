import { createRequestHandler } from "react-router";

export const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

// Ինչ է անում այս ֆայլը. React Router-ի հարցումների մշակիչը (կայքի էջերն ու API-ները), մեկ օրինակ ամբողջ Worker-ի համար։
// Կանչում են workers/app/handle.ts-ը և workers/app/media.ts-ը։
