import type { Group, MeshStandardMaterial, PerspectiveCamera, Texture, Vector3, WebGLRenderer } from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

/** Դիտիչի «սեղանը». ինչ է տալիս viewer.ts-ը յուրաքանչյուր առարկա կառուցողին։ */
export type Bench = {
  renderer: WebGLRenderer;
  camera: PerspectiveCamera;
  controls: OrbitControls;
  /** Առարկան դրվում է սրա մեջ։ */
  root: Group;
  /** Ինչ մաքրել, երբ դիտիչը փակվում է։ */
  disposables: { dispose: () => void }[];
  /** Ամեն կադրի շարժումները (ժամանակը և կադրի տևողությունը՝ վայրկյանով)։ */
  tick: ((t: number, dt: number) => void)[];
  photoMaterial: (map: Texture, extra?: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]>) => MeshStandardMaterial;
  loadTexture: (url: string) => Promise<Texture>;
  /** Թույլ հեռախոս. պարզ տարբերակ (quality.ts)։ */
  light: boolean;
  /** Կտորների քանակը՝ ըստ որակի (լրիվում՝ `n`, միշտ 8-ի բազմապատիկ)։ */
  segs: (n: number) => number;
  /** Դեռ շարժվում է. նկարել հաջորդ կադրն էլ (թույլ հեռախոսում նկարելը կանգ է առնում)։ */
  wake: () => void;
  /** Ինչին դեռ սպասել մինչև ցույց տալը (օրինակ՝ ծխի shader-ները)։ */
  pending: Promise<unknown>[];
  /** Հեռավորություն, որ իրը (բարձրություն × լայնություն) տեղավորվի կադրում։ */
  fit: (height: number, width: number) => number;
  /** Կառուցողը դնում է՝ ուր նայել, ինչքան հեռվից, և կափարիչի կոճակը (եթե կա)։ */
  target: Vector3;
  distance: number;
  lidToggle?: () => boolean;
  /** Առարկան կարելի է հրել հպումով (բուրվառ). `at`՝ հպված կետը։ */
  push?: (at: Vector3) => void;
};

// Ինչ է անում այս ֆայլը. դիտիչի և առարկաները կառուցող ֆայլերի ընդհանուր տիպը։
