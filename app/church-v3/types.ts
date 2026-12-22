export type Slide = {
  id: string;
  slug: string;
  title: string;
  text: string;
  /** Այս թեմայի իսկական էջը կայքում։ */
  to: string;
  bg: string;
  accent: string;
  paint: string;
  letter: string;
  note: string;
};

/** "" = գլխավոր (6 բաժին), մնացածը՝ բաժնի բանալիով։ */
export type Decks = Record<string, Slide[]>;

export type View = { kind: "deck" | "read"; deck: string; index: number };

// Ինչ է անում այս ֆայլը. v3-ի ընդհանուր տիպերը։
