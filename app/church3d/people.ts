// Մարդուկները ներսի տեսարանում (Պատարագի քայլերի համար)՝ առանց դեմքի։
import { BoxGeometry, type BufferGeometry, CapsuleGeometry, Group, LatheGeometry, Mesh, MeshLambertMaterial, SphereGeometry, Vector2 } from "three";
import type { Person, Role } from "./model";

export const ROBE = "#1e1b1f";
export const VESTED = "#b8862f";
const ROLE_COLORS: Record<Role, string[]> = {
  priest: [ROBE],
  deacon: ["#ece5d8"],
  dpir: ["#e6e0d4"],
  believer: ["#5b6b7a", "#7a5b5b", "#4f5f4a", "#6b5a74", "#8a7a62"],
};

/** Մարդուկներ՝ առանց դեմքի. զգեստ, ուսեր, ձեռքեր, գլուխ (~1,75 մ)։ Երկրաչափությունը ընդհանուր է բոլորի համար։ */
export function createPeople() {
  const body = new LatheGeometry([[0, 0], [0.3, 0], [0.29, 0.15], [0.23, 0.8], [0.2, 1.2], [0.19, 1.36], [0.12, 1.45], [0.06, 1.48], [0, 1.48]].map(([r, h]) => new Vector2(r, h)), 16);
  const arm = new CapsuleGeometry(0.055, 0.5, 4, 8);
  const hand = new SphereGeometry(0.05, 8, 6);
  const head = new SphereGeometry(0.12, 16, 12);
  // Սարկավագի ուրար՝ ուսից կրծքով իջնող ժապավեն։
  const band = new BoxGeometry(0.1, 0.9, 0.02).rotateZ(0.5).translate(0.02, 1.05, 0.215);
  const skin = new MeshLambertMaterial({ color: "#d9b79c" });
  const red = new MeshLambertMaterial({ color: "#8e1f28" });
  const robes = new Map<string, MeshLambertMaterial>();
  const robeOf = (color: string) => {
    const cached = robes.get(color) ?? new MeshLambertMaterial({ color });
    robes.set(color, cached);
    return cached;
  };
  function make(role: Role, index = 0, robe?: MeshLambertMaterial) {
    const colors = ROLE_COLORS[role];
    const material = robe ?? robeOf(colors[index % colors.length]);
    const group = new Group();
    group.add(new Mesh(body, material));
    for (const side of [-1, 1]) {
      const a = new Mesh(arm, material);
      a.position.set(side * 0.2, 1.1, 0.12);
      a.rotation.set(-0.75, 0, side * 0.12);
      const h = new Mesh(hand, skin);
      h.position.set(side * 0.17, 0.9, 0.36);
      group.add(a, h);
    }
    const head3 = new Mesh(head, skin);
    head3.position.y = 1.62;
    group.add(head3);
    if (role === "deacon") group.add(new Mesh(band, red));
    return group;
  }
  const geometries: BufferGeometry[] = [body, arm, hand, head, band];
  return { make, dispose() { for (const g of geometries) g.dispose(); for (const m of robes.values()) m.dispose(); skin.dispose(); red.dispose(); } };
}

export function placePerson(group: Group, person: Person) {
  group.position.set(...person.at);
  group.rotation.y = ((person.rot ?? 0) * Math.PI) / 180;
  return group;
}

// Ինչ է անում այս ֆայլը. կառուցում և տեղադրում է մարդուկներին. կանչում է scene.ts-ը։
