// Սպասքի դիտիչի լույսը՝ ինչպես լուսանկարչի ստուդիայում. լույսերն ու արտացոլվող պատուհանները կանգնած են դիտողի կողմում, պտտվում է առարկան։
import { AmbientLight, DirectionalLight, Group, Mesh, MeshStandardMaterial, type PerspectiveCamera, type Scene, type Texture, type Vector3, type WebGLRenderer } from "three";

export function createStudio(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, room: Texture, shadowSize: number) {
  scene.environment = room;
  const rig = new Group();
  const key = new DirectionalLight(0xfff1dc, 1.9);
  key.position.set(2.5, 4.4, 3.5);
  const rim = new DirectionalLight(0xc9d8ff, 1.1);
  rim.position.set(-3, 2.4, -2.5);
  rig.add(key, key.target, rim, rim.target);
  scene.add(rig, new AmbientLight(0xffffff, 0.3));
  // Թույլ սարքում ստվեր չկա (quality.ts)
  const shadows = shadowSize > 0;
  renderer.shadowMap.autoUpdate = true;
  const mirrors = new Set<MeshStandardMaterial>();
  let turned = Number.NaN;

  return {
    dispose() { key.shadow.map?.dispose(); },
    /** Հեռախոսը չի հասցնում. ստվերը մնում է տեղում, բայց այլևս չի վերահաշվվում։ */
    freezeShadow() { renderer.shadowMap.autoUpdate = false; },
    /** Մոդելը պատրաստ է. ստվերի սահմանը և սեփական արտացոլանք ունեցող նյութերը։ */
    ready(root: Group, center: Vector3, radius: number) {
      rig.position.set(0, center.y, 0);
      renderer.shadowMap.enabled = shadows;
      root.traverse((item) => {
        const mesh = item as Mesh;
        const material = mesh.isMesh ? mesh.material as MeshStandardMaterial : null;
        if (!material || Array.isArray(material) || !material.isMeshStandardMaterial) return;
        if (material.envMap) mirrors.add(material);
        if (!shadows || material.transparent || mesh.userData.shadow || mesh.userData.noShadow) return;
        mesh.castShadow = mesh.receiveShadow = true;
      });
      key.castShadow = shadows;
      const eye = key.shadow.camera, far = key.position.length();
      key.shadow.mapSize.set(shadowSize || 512, shadowSize || 512);
      eye.left = eye.bottom = -radius; eye.right = eye.top = radius; eye.near = Math.max(0.1, far - radius * 1.4); eye.far = far + radius * 1.4;
      key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012; key.shadow.radius = 5; key.shadow.intensity = 0.72;
      eye.updateProjectionMatrix();
    },
    /** Ամեն կադր. ստուդիան մնում է դիտողի հետ (`center`՝ ուր է նայում)։ */
    follow(center: Vector3) {
      const angle = Math.atan2(camera.position.x - center.x, camera.position.z - center.z);
      if (Math.abs(angle - turned) < 1e-4) return;
      turned = angle;
      rig.rotation.y = angle;
      scene.environmentRotation.y = angle;
      for (const material of mirrors) material.envMapRotation.y = angle;
    },
  };
}

// Ինչ է անում այս ֆայլը. 3D սպասքի լույսը, ստվերը և արտացոլանքը. կանչում է viewer.ts-ը։
