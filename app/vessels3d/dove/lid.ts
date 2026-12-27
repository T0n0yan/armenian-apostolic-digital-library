import { CircleGeometry, CylinderGeometry, ExtrudeGeometry, Group, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { LID } from "./body";
import { finish, orient, lathe, floralCross } from "./geometry";
import type { Kit } from "./kit";
import { surfaceY } from "./shape";
import { TAU, smooth } from "./util";

/** Մեջքի օղակը, մյուռոնը և ծխնիով կափարիչը. վերադարձնում է պտտվող մասը։ */
export function addLid(kit: Kit, topY: number) {
  const { model, add, beads, ring, polished, satin, oil } = kit;
  const { LX, RW, RIN, RF } = LID;
  const mount = new Group();
  mount.position.set(LX, topY, 0);
  model.add(mount);
  // օղակ (պատ) և ներսի աման՝ մյուռոնով
  add(lathe([[RW, -7], [RW, 0], [RIN, 0], [RIN, -4.6], [0, -4.6]], 96), satin, mount);
  const oilDisk = add(new CircleGeometry(RIN, 48), oil, mount);
  oilDisk.rotation.x = -Math.PI / 2;
  oilDisk.position.y = -1.7;
  // թեք նստատեղ, որ կպչում է մեջքին (փետուրների եզրը ծածկում է)
  {
    const NA = 72, RR = [RW, RW + 0.7, RW + 1.4, RF - 0.5, RF, RF + 0.25];
    const sp: number[] = [], suv: number[] = [], si: number[] = [];
    for (let a = 0; a <= NA; a++) {
      const ang = (a / NA) * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
      const surf = surfaceY(LX + (RF + 0.25) * ca, (RF + 0.25) * sa) - topY;
      RR.forEach((r, j) => {
        const t = j < 2 ? 0 : j === RR.length - 1 ? 1 : smooth(0, 1, (r - RW - 0.7) / (RF - RW - 0.7));
        const yy = j === RR.length - 1 ? surf - 0.6 : (j < 2 ? 0 : (surf + 0.45) * t);
        sp.push(r * ca, yy, -r * sa);
        suv.push(a / NA, j / (RR.length - 1));
      });
    }
    const M = RR.length;
    for (let a = 0; a < NA; a++) for (let j = 0; j < M - 1; j++) {
      const i0 = a * M + j, i1 = (a + 1) * M + j;
      si.push(i0, i0 + 1, i1, i1, i0 + 1, i1 + 1);
    }
    const seat = orient(finish(sp, suv, si), 1, new Vector3(0, 1, 0));
    add(seat, satin, mount);
    const outer: Vector3[] = [];
    for (let a = 0; a < 40; a++) {
      const ang = (a / 40) * TAU, r = RF - 0.35;
      const surf = surfaceY(LX + (RF + 0.25) * Math.cos(ang), (RF + 0.25) * Math.sin(ang)) - topY;
      outer.push(new Vector3(r * Math.cos(ang), (surf + 0.45) * smooth(0, 1, (r - RW - 0.7) / (RF - RW - 0.7)) + 0.2, -r * Math.sin(ang)));
    }
    beads(mount, polished, 0.24, outer);
  }
  // ծխնի՝ պոչի կողմում
  const HX = -(RW + 1.25);
  for (const z of [-1.55, 1.55]) {
    const k2 = add(new CylinderGeometry(0.48, 0.48, 1, 20), satin, mount);
    k2.rotation.x = Math.PI / 2;
    k2.position.set(HX, 0.35, z);
  }
  const hingePlate = add(new CylinderGeometry(0.9, 0.9, 4.1, 20, 1, false, 0, Math.PI), satin, mount);
  hingePlate.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  hingePlate.position.set(HX + 0.6, -0.4, 0);
  hingePlate.scale.set(1, 1, 0.5);
  const pivot = new Group();
  pivot.position.set(HX, 0.35, 0);
  mount.add(pivot);
  const lid = new Group();
  lid.position.set(-HX, -0.35, 0);
  pivot.add(lid);
  const LR = 4.55;
  const lidProf: number[][] = [[0, 0], [LR, 0], [LR + 0.1, 0.15], [LR + 0.1, 0.55], [LR - 0.25, 0.75], [3.95, 0.8]];
  for (let i = 1; i <= 12; i++) { const t = (i / 12) * (Math.PI / 2); lidProf.push([3.95 * Math.cos(t), 0.8 + 2.5 * Math.sin(t)]); }
  add(lathe(lidProf, 96), polished, lid);
  beads(lid, polished, 0.23, ring(38, 4.12, 0.86));
  const barrel = add(new CylinderGeometry(0.46, 0.46, 2, 20), satin, lid);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(HX, 0.35, 0);
  const strap = add(new CylinderGeometry(0.5, 0.5, 1.6, 12), satin, lid);
  strap.rotation.z = Math.PI / 2;
  strap.position.set(HX + 0.75, 0.35, 0);
  strap.scale.set(0.45, 1, 1.6);
  const tab = add(new CylinderGeometry(0.75, 0.75, 0.32, 20, 1, false, -Math.PI / 2, Math.PI), polished, lid); // բռնելու լեզվակ
  tab.position.set(LR - 0.05, 0.35, 0);
  // գագաթին՝ գնդիկ և հայկական խաչ
  const knob = add(new SphereGeometry(0.75, 24, 16), polished, lid);
  knob.position.y = 3.75;
  // ծաղկյա խաչ՝ կենտրոնում շրջանաձև մեդալիոն (երկու կողմից)
  const crossGeo = new ExtrudeGeometry(floralCross(), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 3, curveSegments: 10 });
  crossGeo.translate(0, 0, -0.07);
  const cs = 3.2;
  const crossMesh = add(crossGeo, polished, lid);
  crossMesh.scale.set(cs, cs, cs);
  crossMesh.position.y = 4.9 + 1.45 * cs;
  for (const zz of [1, -1]) {
    const medal = add(new TorusGeometry(0.3 * cs, 0.055 * cs, 10, 32), polished, lid);
    medal.position.set(0, crossMesh.position.y, zz * 0.2 * cs);
    const boss = add(new SphereGeometry(0.17 * cs, 16, 10), polished, lid);
    boss.position.copy(medal.position);
    boss.scale.z = 0.5;
  }
  const stemC = add(new CylinderGeometry(0.26, 0.4, 1.2, 16), polished, lid);
  stemC.position.y = 4.6;
  return pivot;
}

// Ինչ է անում այս ֆայլը. մեջքի կափարիչը խաչով. օգտագործում է aghavni.ts-ը։
