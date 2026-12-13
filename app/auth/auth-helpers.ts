/** Բայթերը՝ փոքրատառ hex տողով (ամեն բայթը՝ 2 նիշ)։ */
export function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Երկու տողի համեմատում միշտ նույն ժամանակում, որ ստորագրությունը չգուշակեն ժամանակով։ */
export function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return difference === 0;
}

/** Cookie-ի արժեքը ըստ անվան, կամ null։ Արժեքի մեջ «=» կարող է լինել։ */
export function readCookie(request: Request, name: string) {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

// Ինչ է անում այս ֆայլը. մուտքի (auth) ընդհանուր փոքր օգնականները՝ hex, անվտանգ համեմատում, cookie կարդալ։
// Կանչում են app/auth/telegram-user.server.ts, telegram-login.ts և google.server.ts ֆայլերը։
