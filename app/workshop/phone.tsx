// «Հեռախոսով»՝ QR կոդ, որով հեռախոսը մտնում է նույն արհեստանոցը։
import { useEffect, useState } from "react";
import { Dialog } from "./bits";
import { server } from "./server";

export function Phone({ onClose }: { onClose: () => void }) {
  const [state, setState] = useState<{ qr?: string; link?: string; error?: string }>({});
  useEffect(() => { server.phone().then(setState).catch((error: Error) => setState({ error: error.message })); }, []);
  return (
    <Dialog title="Հավաքիր հեռախոսով" onClose={onClose}>
      {state.error ? <p className="wrong">{state.error}</p> : state.qr ? <img className="qr" src={state.qr} alt="QR կոդ՝ հեռախոսով բացելու համար" /> : <p>Պատրաստում եմ կոդը…</p>}
      <ol className="how"><li>Հեռախոսը միացրու նույն Wi-Fi-ին, ինչ Mac-ը։</li><li>Բացիր հեռախոսի տեսախցիկը և ուղղիր այս կոդին։</li><li>Սեղմիր բացված հղումը։ Փոփոխությունները երևում են երկու տեղում էլ։</li></ol>
      <p className="note">Mac-ը պետք է միացած մնա։ Եթե Mac-ը հարցնի՝ թույլ տալ կապերը, սեղմիր «Allow»։ Կոդն ուրիշին մի տուր. դրանով կարելի է փոխել եկեղեցիներդ։</p>
      <div className="actions"><button type="button" className="main" onClick={onClose}>Պատրաստ է</button></div>
    </Dialog>
  );
}

// Ինչ է անում այս ֆայլը. ցույց է տալիս հեռախոսի QR կոդը. կանչում են home.tsx-ը և editor.tsx-ը։
