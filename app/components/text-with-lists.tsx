import { Fragment } from "react";
import { textParts } from "../utils/text-parts";

/**
 * Պատասխանի/բլոկի տեքստը՝ ցուցակները իսկական `<ul><li>`-ով (առաջ «- »-երը երևում էին որպես տեքստ)։
 * `className`-ը տրվում է ամեն պարբերությանն ու ցուցակին (տառաչափ, գույն)։
 */
export function TextWithLists({ text, className = "" }: { text: string; className?: string }) {
  return (
    <>
      {textParts(text).map((part, index) => (
        <Fragment key={index}>
          {part.kind === "list" ? (
            <ul className={`${className} m-0 grid list-disc gap-1 pl-6 marker:text-gold`}>
              {part.items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}
            </ul>
          ) : <p className={`${className} m-0 whitespace-pre-line`}>{part.text}</p>}
        </Fragment>
      ))}
    </>
  );
}
