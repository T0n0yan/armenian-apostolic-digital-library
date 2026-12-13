import { useLayoutEffect, useState, type RefObject } from "react";

import type { ChatMessage, ClientEvent } from "../../utils/private-chat";
import type { Pending } from "./chat-format";

/** Ոլորումը. նոր նամակին՝ ներքև, հին նամակներ բեռնելիս՝ նույն տեղում, վերևին մոտենալիս՝ բեռնել ավելի հինը։ */
export function useChatScroll({ listRef, restoreFrom, stickToBottom, loadingOlder, messages, pending, typingUntil, height, hasMore, send }: {
  listRef: RefObject<HTMLDivElement | null>; restoreFrom: RefObject<number | null>; stickToBottom: RefObject<boolean>; loadingOlder: RefObject<boolean>;
  messages: ChatMessage[]; pending: Pending[]; typingUntil: number; height: number | null; hasMore: boolean; send: (event: ClientEvent) => boolean;
}) {
  const [awayFromBottom, setAwayFromBottom] = useState(false);

  // Ներքև իջնել նոր նամակի դեպքում, իսկ հին նամակներ բեռնելիս՝ մնալ նույն տեղում։
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (restoreFrom.current !== null) { list.scrollTop = list.scrollHeight - restoreFrom.current; restoreFrom.current = null; return; }
    if (stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, [messages, pending, typingUntil, height]);

  const onScroll = () => {
    const list = listRef.current;
    if (!list) return;
    const distance = list.scrollHeight - list.scrollTop - list.clientHeight;
    stickToBottom.current = distance < 80;
    setAwayFromBottom(distance > 400);
    if (list.scrollTop < 120 && hasMore && !loadingOlder.current && messages[0]) {
      loadingOlder.current = send({ type: "history", before: messages[0].id });
    }
  };

  return { awayFromBottom, onScroll };
}

// Ինչ է անում այս ֆայլը. անձնական չատի ոլորման վարքը։ Կանչում է private-chat.tsx-ը։
