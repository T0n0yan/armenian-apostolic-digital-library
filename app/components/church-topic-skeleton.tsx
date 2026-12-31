import { ArrowLeft, Search } from "lucide-react";

import { Bone, Lines } from "./page-bones";
import "./card-bar.css";
import "./church-topic-skeleton.css";

/** «Կարգեր և վարքեր»-ի թեմա՞ է (/church/rites/matagh). բաժնի ցանկերը և սևագիրը՝ ոչ։ */
export const isChurchTopicPath = (pathname: string) => /^\/church\/(?!section\/|preview\/|v3\/)[^/]+\/[^/]+\/?$/u.test(pathname);

/** Թեմայի էջի կմախքը. վերևում նկարի տեղը, կոճակները, ձախից վերնագիրը, տակը՝ մեկ մեծ քարտ «Ինչո՞ւ»-ի վահանակով (համակարգչում՝ նաև ձախի ցանկը)։ */
export function ChurchTopicSkeleton() {
  return (
    <div className="church-bones">
      <Bone className="church-bones-art" />
      <div className="church-bones-head">
        <span><ArrowLeft size={17} strokeWidth={2} /><Bone className="h-3.5 w-20 rounded-full" /></span>
        <span className="church-bones-find"><b>Որոնել</b><Search size={17} strokeWidth={2} /></span>
      </div>
      <div className="church-bones-text">
        <Bone className="church-bones-title w-1/2 max-w-[340px]" />
        <div className="church-bones-columns">
          <div className="church-bones-list paper-card"><Bone className="h-3.5 w-1/3 rounded-full" /><Bone className="h-3.5 w-1/2 rounded-full" /></div>
          <div className="church-bones-card paper-card">
            <Bone className="h-5 w-24 rounded-full" />
            <Bone className="h-3 w-3/5 rounded-full" />
            <Lines count={3} />
            <div className="grid gap-3 rounded-button bg-[rgb(217_181_111/16%)] px-4 py-4">
              <Bone className="h-3.5 w-16 rounded-full" />
              <Lines count={7} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. Կարգերի մեկ թեմայի էջի կմախքը, մինչև էջը բեռնվի (օր.՝ գլխավորի Նռնօրհնեքի քարտից). կանչում է page-skeleton.tsx-ը։
