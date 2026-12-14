import * as THREE from 'three';
import { MissionBuildingType, ShopItemCategory } from '../types';

/**
 * High-fidelity procedural 3D cartoon architectural models for "Həndəsə şəhəri – Gənc memar".
 * Features:
 * - Cached PBR material palette for fast mobile & tablet rendering.
 * - True multi-stage build tags (userData.buildStage: 0=foundation, 1=walls, 2=roof, 3=details).
 * - Articulated walking citizens, spinning car wheels, multi-jet fountains with ripples,
 *   sailing riverboat, gliding birds, and working tower crane with sliding trolley.
 */

const matCache = new Map<string, THREE.MeshStandardMaterial>();

function mat(
  color: number,
  roughness = 0.72,
  metalness = 0.05,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  if (!extra) {
    const key = `${color}_${roughness}_${metalness}`;
    let cached = matCache.get(key);
    if (!cached) {
      cached = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      matCache.set(key, cached);
    }
    return cached;
  }
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function tagStage(objs: THREE.Object3D | THREE.Object3D[], stage: 0 | 1 | 2 | 3) {
  const list = Array.isArray(objs) ? objs : [objs];
  for (const o of list) {
    o.userData.buildStage = stage;
    o.userData.baseY = o.position.y;
  }
}

function enableShadows(group: THREE.Object3D, cast = true, receive = true) {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
}

/** Soft radial contact shadow decal beneath grounded props */
let contactShadowTex: THREE.CanvasTexture | null = null;
export function createContactShadowPlane(radius = 2.0): THREE.Mesh {
  if (!contactShadowTex) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.14)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    contactShadowTex = new THREE.CanvasTexture(c);
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}

/** Procedural crosswalk texture */
export function createCrosswalkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#f8fafc';
  for (let i = 10; i < 120; i += 24) {
    ctx.fillRect(i, 14, 12, 100);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural cartoon sunlit meadow grass texture with subtle tiles & wildflowers */
export function createGrassTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6ec85c';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle geometric meadow checkerboard patches for crisp cartoon scale
  ctx.fillStyle = 'rgba(130, 224, 108, 0.28)';
  for (let gx = 0; gx < 256; gx += 64) {
    for (let gy = 0; gy < 256; gy += 64) {
      if ((gx / 64 + gy / 64) % 2 === 0) {
        ctx.fillRect(gx, gy, 64, 64);
      }
    }
  }
  // Grass blades & tiny daisy dots
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = i % 12 === 0 ? 'rgba(254, 249, 195, 0.7)' : 'rgba(72, 165, 68, 0.35)';
    ctx.fillRect(x, y, i % 12 === 0 ? 3 : 5, i % 12 === 0 ? 3 : 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural cartoon window pane with crisp frame & sunlit sky reflection */
let windowPaneTex: THREE.CanvasTexture | null = null;
function getWindowMaterial(): THREE.MeshStandardMaterial {
  if (!windowPaneTex) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 64, 64);
    const grad = ctx.createLinearGradient(0, 0, 64, 64);
    grad.addColorStop(0, '#7dd3fc');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(6, 6, 52, 52);
    // Diagonal specular shine
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(10, 6);
    ctx.lineTo(28, 6);
    ctx.lineTo(6, 28);
    ctx.lineTo(6, 10);
    ctx.fill();
    // Window crossbars
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(29, 6, 6, 52);
    ctx.fillRect(6, 29, 52, 6);
    windowPaneTex = new THREE.CanvasTexture(c);
    windowPaneTex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({
    map: windowPaneTex,
    roughness: 0.2,
    metalness: 0.22,
  });
}

/** Procedural cartoon tree with sculpted multi-tier foliage & wind sway pivot */
export function createCartoonTree(variant: 'round' | 'pine' | 'blossom' = 'round', scale = 1): THREE.Group {
  const group = new THREE.Group();
  const shadow = createContactShadowPlane(1.1);
  group.add(shadow);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.3, 1.35, 8),
    mat(0x8b5a2b, 0.9, 0.0)
  );
  trunk.position.y = 0.675;
  group.add(trunk);

  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'swayPart';
  canopyGroup.position.y = 1.25;

  if (variant === 'pine') {
    const colors = [0x267a44, 0x339e56, 0x49c26b];
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.08 - i * 0.24, 1.28 - i * 0.14, 8),
        mat(colors[i], 0.78, 0.02)
      );
      cone.position.y = 0.52 + i * 0.72;
      canopyGroup.add(cone);
    }
  } else {
    const c1 = variant === 'blossom' ? 0xf472b6 : 0x34b054;
    const c2 = variant === 'blossom' ? 0xf9a8d4 : 0x52d16b;
    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), mat(c1, 0.74, 0.02));
    main.position.set(0, 0.88, 0);
    const puff1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.64, 1), mat(c2, 0.72, 0.02));
    puff1.position.set(0.56, 0.56, 0.32);
    const puff2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 1), mat(c2, 0.72, 0.02));
    puff2.position.set(-0.52, 0.68, -0.26);
    const puff3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 1), mat(c1, 0.76, 0.02));
    puff3.position.set(0.12, 1.48, -0.1);
    canopyGroup.add(main, puff1, puff2, puff3);
  }

  group.add(canopyGroup);
  group.scale.setScalar(scale);
  enableShadows(group);
  shadow.castShadow = false;
  return group;
}

/** Procedural cartoon fluffy cloud */
export function createCartoonCloud(scale = 1): THREE.Group {
  const group = new THREE.Group();
  const cloudMat = mat(0xffffff, 0.94, 0.0);
  const offsets: [number, number, number, number][] = [
    [0, 0, 0, 1.45],
    [1.25, -0.2, 0.15, 1.05],
    [-1.25, -0.16, -0.1, 1.1],
    [0.52, 0.48, -0.2, 0.96],
    [-0.55, 0.38, 0.25, 0.9],
  ];
  for (const [x, y, z, r] of offsets) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat);
    puff.position.set(x, y, z);
    group.add(puff);
  }
  group.scale.set(scale, scale * 0.72, scale * 0.85);
  return group;
}

/** Procedural gliding cartoon bird with flapping wings */
export function createCartoonBird(): THREE.Group {
  const bird = new THREE.Group();
  const wingMat = mat(0xffffff, 0.8);
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.38, 6), mat(0xf8fafc, 0.75));
  body.rotation.x = Math.PI / 2;
  bird.add(body);

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.16), wingMat);
  wingL.position.set(-0.22, 0.02, 0);
  wingL.name = 'wingL';
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.16), wingMat);
  wingR.position.set(0.22, 0.02, 0);
  wingR.name = 'wingR';

  bird.add(wingL, wingR);
  return bird;
}

/** Procedural cartoon river sailboat */
export function createCartoonSailboat(): THREE.Group {
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 0.75), mat(0xea580c, 0.45, 0.1));
  hull.position.y = 0.18;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.65, 4), mat(0xea580c, 0.45, 0.1));
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0.95, 0.2, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.65, 6), mat(0x78350f, 0.8));
  mast.position.set(0.05, 1.0, 0);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0.85, 0);
  sailShape.lineTo(0, 1.3);
  sailShape.closePath();
  const sail = new THREE.Mesh(
    new THREE.ShapeGeometry(sailShape),
    mat(0xffffff, 0.75, 0.0, { side: THREE.DoubleSide })
  );
  sail.position.set(0.1, 0.45, 0);

  boat.add(hull, bow, mast, sail);
  enableShadows(boat, true, false);
  return boat;
}

/** Procedural cartoon car with spinning wheels, bouncy cabin, bumper, headlights & taillights */
export function createCartoonCar(bodyColor = 0xef4444): THREE.Group {
  const car = new THREE.Group();

  const chassis = new THREE.Group();
  chassis.name = 'carChassis';

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.46, 0.88),
    mat(bodyColor, 0.28, 0.25)
  );
  body.position.y = 0.43;
  chassis.add(body);

  // Bumper accents
  const bumperMat = mat(0xe2e8f0, 0.3, 0.55);
  const frontBump = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.92), bumperMat);
  frontBump.position.set(0.82, 0.28, 0);
  const rearBump = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.92), bumperMat);
  rearBump.position.set(-0.82, 0.28, 0);
  chassis.add(frontBump, rearBump);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.44, 0.76),
    mat(0xbae6fd, 0.12, 0.38)
  );
  cabin.position.set(-0.08, 0.84, 0);
  chassis.add(cabin);

  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.1, 0.8),
    mat(bodyColor, 0.3, 0.22)
  );
  roofCap.position.set(-0.08, 1.07, 0);
  chassis.add(roofCap);

  // Headlights & Taillights
  const headMat = mat(0xfef08a, 0.15, 0.1, { emissive: 0xfde047, emissiveIntensity: 0.6 });
  const tailMat = mat(0xfca5a5, 0.2, 0.1, { emissive: 0xef4444, emissiveIntensity: 0.55 });
  for (const lz of [-0.27, 0.27]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.17), headMat);
    hl.position.set(0.82, 0.47, lz);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.17), tailMat);
    tl.position.set(-0.82, 0.47, lz);
    chassis.add(hl, tl);
  }
  car.add(chassis);

  // Spinning wheels
  const tireMat = mat(0x1e293b, 0.86, 0.05);
  const rimMat = mat(0xf1f5f9, 0.25, 0.7);
  const spokeMat = mat(0x475569, 0.4, 0.5);
  const wheelCoords: [number, number][] = [
    [0.5, 0.46],
    [0.5, -0.46],
    [-0.5, 0.46],
    [-0.5, -0.46],
  ];
  for (const [wx, wz] of wheelCoords) {
    const wheel = new THREE.Group();
    wheel.name = 'carWheel';
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.17, 12), tireMat);
    tire.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.19, 10), rimMat);
    rim.rotation.x = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.2), spokeMat);
    wheel.add(tire, rim, spoke);
    wheel.position.set(wx, 0.23, wz);
    car.add(wheel);
  }

  enableShadows(car, true, false);
  return car;
}

/** Articulated walking cartoon citizen with swinging legs, arms, head & hat */
export function createCartoonCitizen(shirtColor: number, pantsColor = 0x334155): THREE.Group {
  const person = new THREE.Group();

  const legLPivot = new THREE.Group();
  legLPivot.position.set(-0.09, 0.34, 0);
  legLPivot.name = 'legL';
  const legLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.34, 8), mat(pantsColor, 0.85));
  legLMesh.position.y = -0.17;
  legLPivot.add(legLMesh);

  const legRPivot = new THREE.Group();
  legRPivot.position.set(0.09, 0.34, 0);
  legRPivot.name = 'legR';
  const legRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.34, 8), mat(pantsColor, 0.85));
  legRMesh.position.y = -0.17;
  legRPivot.add(legRMesh);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.42, 10), mat(shirtColor, 0.68));
  torso.position.y = 0.55;

  const armLPivot = new THREE.Group();
  armLPivot.position.set(-0.21, 0.7, 0);
  armLPivot.name = 'armL';
  const armLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.32, 6), mat(shirtColor, 0.68));
  armLMesh.position.y = -0.14;
  armLPivot.add(armLMesh);

  const armRPivot = new THREE.Group();
  armRPivot.position.set(0.21, 0.7, 0);
  armRPivot.name = 'armR';
  const armRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.32, 6), mat(shirtColor, 0.68));
  armRMesh.position.y = -0.14;
  armRPivot.add(armRMesh);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat(0xfcd5b5, 0.65));
  head.position.y = 0.93;

  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.09, 10), mat(shirtColor, 0.48));
  hat.position.y = 1.07;

  person.add(legLPivot, legRPivot, torso, armLPivot, armRPivot, head, hat);
  enableShadows(person, true, false);
  return person;
}

/** Procedural working yellow tower crane with rotating jib, sliding trolley, and lowering hook+block */
export function createConstructionCrane(): THREE.Group {
  const crane = new THREE.Group();
  const yellow = mat(0xf59e0b, 0.38, 0.32);
  const darkMetal = mat(0x334155, 0.45, 0.65);

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 1.7), mat(0x94a3b8, 0.85, 0.05));
  base.position.y = 0.21;
  crane.add(base);

  // Open lattice-style tower mast (4 corner posts + crossbars)
  for (const [mx, mz] of [
    [-0.22, -0.22],
    [0.22, -0.22],
    [-0.22, 0.22],
    [0.22, 0.22],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 5.7, 6), yellow);
    post.position.set(mx, 3.15, mz);
    crane.add(post);
  }
  for (let y = 1.0; y <= 5.5; y += 0.95) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.52), yellow);
    rung.position.y = y;
    crane.add(rung);
  }

  // Rotating jib assembly
  const jibPivot = new THREE.Group();
  jibPivot.name = 'craneJib';
  jibPivot.position.y = 6.05;

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.78, 0.78), mat(0x0284c7, 0.22, 0.3));
  cab.position.set(0.35, -0.1, 0);
  jibPivot.add(cab);

  const boom = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.32, 0.38), yellow);
  boom.position.set(1.5, 0.28, 0);
  jibPivot.add(boom);

  const apex = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.15, 4), yellow);
  apex.position.set(0, 0.98, 0);
  jibPivot.add(apex);

  const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.7, 0.75), darkMetal);
  counterWeight.position.set(-1.25, 0.24, 0);
  jibPivot.add(counterWeight);

  // Sliding Trolley + Hoist Cable + Suspended Geometric Block
  const trolley = new THREE.Group();
  trolley.name = 'craneTrolley';
  trolley.position.set(2.8, 0.08, 0);

  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.45), darkMetal);
  trolley.add(carriage);

  const hookGroup = new THREE.Group();
  hookGroup.name = 'craneHook';

  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), darkMetal);
  cable.position.y = -1.2;
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12, Math.PI * 1.4), darkMetal);
  hook.position.y = -2.42;
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 0.82), mat(0xf97316, 0.52, 0.1));
  block.position.y = -2.82;
  hookGroup.add(cable, hook, block);

  trolley.add(hookGroup);
  jibPivot.add(trolley);
  crane.add(jibPivot);

  enableShadows(crane);
  return crane;
}

/** Procedural colorful spinning Ferris wheel */
export function createFerrisWheel(scale = 1): THREE.Group {
  const fw = new THREE.Group();
  const baseMat = mat(0xe2e8f0, 0.75, 0.1);
  const supportMat = mat(0x0284c7, 0.35, 0.45);
  const rimMat = mat(0xf8fafc, 0.28, 0.5);

  const platform = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.4, 16), baseMat);
  platform.position.y = 0.2;
  fw.add(platform);

  for (const zSign of [-1, 1]) {
    for (const xSign of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.2, 8), supportMat);
      leg.position.set(xSign * 1.15, 2.55, zSign * 0.75);
      leg.rotation.z = xSign * 0.35;
      fw.add(leg);
    }
  }

  const wheel = new THREE.Group();
  wheel.name = 'ferrisWheelRotor';
  wheel.position.set(0, 4.9, 0);

  const rimFront = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.12, 10, 32), rimMat);
  rimFront.position.z = 0.42;
  const rimBack = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.12, 10, 32), rimMat);
  rimBack.position.z = -0.42;
  wheel.add(rimFront, rimBack);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.35, 16), mat(0xf59e0b, 0.3, 0.5));
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);

  const cabinColors = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0x8b5cf6, 0xec4899, 0x06b6d4, 0xf97316];
  const spokes = 8;
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 7.0, 6), rimMat);
    spoke.rotation.z = angle;
    wheel.add(spoke);

    const gondolaPivot = new THREE.Group();
    gondolaPivot.name = 'ferrisGondola';
    gondolaPivot.position.set(Math.cos(angle) * 3.5, Math.sin(angle) * 3.5, 0);

    const pod = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.78, 0.85),
      mat(cabinColors[i % cabinColors.length], 0.32, 0.2)
    );
    pod.position.y = -0.42;
    gondolaPivot.add(pod);
    wheel.add(gondolaPivot);
  }

  fw.add(wheel);
  fw.scale.setScalar(scale);
  enableShadows(fw);
  return fw;
}

/** Unbuilt mission plot marker with glowing blueprint pad, survey stakes, and rotating number badge */
export function createMissionPlotMarker(
  missionId: number,
  width: number,
  depth: number,
  isNextAvailable: boolean
): THREE.Group {
  const group = new THREE.Group();
  const padColor = isNextAvailable ? 0x38bdf8 : 0x94a3b8;
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.14, depth),
    mat(padColor, 0.76, 0.05, { transparent: true, opacity: isNextAvailable ? 0.56 : 0.34 })
  );
  pad.position.y = 0.07;
  pad.receiveShadow = true;
  group.add(pad);

  const stakeMat = mat(isNextAvailable ? 0xf59e0b : 0x64748b, 0.6, 0.1);
  const hw = width / 2 - 0.25;
  const hd = depth / 2 - 0.25;
  for (const [sx, sz] of [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ]) {
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.82, 8), stakeMat);
    stake.position.set(sx, 0.41, sz);
    group.add(stake);
  }

  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8), mat(0x475569, 0.5, 0.5));
  signPost.position.y = 0.7;
  group.add(signPost);

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isNextAvailable ? '#0284c7' : '#64748b';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(missionId), 64, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.12, 20),
    [mat(0xffffff, 0.5), new THREE.MeshBasicMaterial({ map: tex }), mat(0xffffff, 0.5)]
  );
  badge.rotation.x = Math.PI / 2;
  badge.position.y = 1.72;
  badge.name = 'floatingBadge';
  group.add(badge);

  return group;
}

/** Shared animated water spray assembly for fountains */
function buildFountainSpray(dropCount: number, maxRadius: number, maxHeight: number): THREE.Group {
  const sprayGroup = new THREE.Group();
  sprayGroup.name = 'fountainWater';
  sprayGroup.userData.maxRadius = maxRadius;
  sprayGroup.userData.maxHeight = maxHeight;

  const dropMat = mat(0x7dd3fc, 0.08, 0.1, { emissive: 0x38bdf8, emissiveIntensity: 0.35 });
  // Central vertical jet
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.85, 10), dropMat);
  jet.position.y = 0.32;
  jet.name = 'fountainJet';
  sprayGroup.add(jet);

  for (let i = 0; i < dropCount; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), dropMat);
    drop.userData.phase = (i / dropCount) * 1.0;
    drop.userData.angle = (i % 10) * ((Math.PI * 2) / 10);
    drop.userData.isDrop = true;
    sprayGroup.add(drop);
  }
  return sprayGroup;
}

/** Creates each of the 10 Mission buildings with true 4-stage build tags (0: foundation, 1: walls, 2: roof, 3: details) */
export function createMissionBuilding(type: MissionBuildingType): THREE.Group {
  const group = new THREE.Group();
  const winMat = getWindowMaterial();

  switch (type) {
    case 'house_m1': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.26, 4.0), mat(0xcbd5e1, 0.85));
      base.position.y = 0.13;
      const path = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.85), mat(0x94a3b8, 0.85));
      path.position.set(0, 0.28, 1.75);
      tagStage([base, path], 0);

      const walls = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.05, 2.85), mat(0xfef3c7, 0.72));
      walls.position.y = 1.28;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.18, 0.14), mat(0x7c2d12, 0.7));
      door.position.set(0, 0.85, 1.44);
      const winL = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.12), winMat);
      winL.position.set(-1.08, 1.4, 1.44);
      const winR = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.12), winMat);
      winR.position.set(1.08, 1.4, 1.44);
      tagStage([walls, door, winL, winR], 1);

      const roofShape = new THREE.Shape();
      roofShape.moveTo(-2.15, 0);
      roofShape.lineTo(2.15, 0);
      roofShape.lineTo(0, 1.42);
      roofShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
        depth: 3.3,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.08,
        bevelSegments: 2,
      });
      roofGeo.center();
      const roof = new THREE.Mesh(roofGeo, mat(0xea580c, 0.48, 0.1));
      roof.position.y = 2.95;
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.15, 0.46), mat(0xb45309, 0.82));
      chimney.position.set(1.05, 3.22, -0.7);
      tagStage([roof, chimney], 2);

      const bush1 = createCartoonTree('blossom', 0.45);
      bush1.position.set(-1.95, 0.25, 1.35);
      const bush2 = createCartoonTree('round', 0.44);
      bush2.position.set(1.95, 0.25, 1.35);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        mat(0xfef08a, 0.2, 0.1, { emissive: 0xfacc15, emissiveIntensity: 0.7 })
      );
      lamp.position.set(0.55, 1.55, 1.52);
      tagStage([bush1, bush2, lamp], 3);

      group.add(base, path, walls, door, winL, winR, roof, chimney, bush1, bush2, lamp);
      break;
    }

    case 'school_garden_m2': {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.2, 4.9), mat(0x4ade80, 0.84));
      lawn.position.y = 0.1;
      tagStage(lawn, 0);
      group.add(lawn);

      const fenceGroup = new THREE.Group();
      const fenceMat = mat(0xf8fafc, 0.62);
      const postPositions = [-2.3, -1.15, 0, 1.15, 2.3];
      for (const p of postPositions) {
        for (const [x, z] of [
          [p, -2.3],
          [p, 2.3],
          [-2.3, p],
          [2.3, p],
        ]) {
          if (Math.abs(x) < 0.1 && z > 2.0) continue;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.66, 0.17), fenceMat);
          post.position.set(x, 0.52, z);
          fenceGroup.add(post);
        }
      }
      const railBack = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.11, 0.08), fenceMat);
      railBack.position.set(0, 0.6, -2.3);
      const railLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 4.6), fenceMat);
      railLeft.position.set(-2.3, 0.6, 0);
      const railRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 4.6), fenceMat);
      railRight.position.set(2.3, 0.6, 0);
      fenceGroup.add(railBack, railLeft, railRight);
      tagStage(fenceGroup, 1);
      group.add(fenceGroup);

      const t1 = createCartoonTree('round', 0.72);
      t1.position.set(-1.35, 0.2, -1.25);
      const t2 = createCartoonTree('blossom', 0.66);
      t2.position.set(1.35, 0.2, -1.25);
      tagStage([t1, t2], 2);

      const centerBed = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.28, 16), mat(0xf43f5e, 0.72));
      centerBed.position.y = 0.3;
      const benchMat = mat(0xb45309, 0.76);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.42), benchMat);
      b1.position.set(-1.2, 0.45, 1.15);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.42), benchMat);
      b2.position.set(1.2, 0.45, 1.15);
      tagStage([centerBed, b1, b2], 3);
      group.add(t1, t2, centerBed, b1, b2);
      break;
    }

    case 'library_m3': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.36, 4.1), mat(0xe2e8f0, 0.8));
      plinth.position.y = 0.18;
      tagStage(plinth, 0);

      const body = new THREE.Mesh(new THREE.BoxGeometry(4.35, 2.35, 3.25), mat(0xfef9c3, 0.72));
      body.position.y = 1.53;
      const colGroup = new THREE.Group();
      const colMat = mat(0xffffff, 0.65);
      for (const cx of [-1.55, -0.55, 0.55, 1.55]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.3, 10), colMat);
        col.position.set(cx, 1.5, 1.68);
        colGroup.add(col);
      }
      tagStage([body, colGroup], 1);

      const triShape = new THREE.Shape();
      triShape.moveTo(-2.55, 0);
      triShape.lineTo(2.55, 0);
      triShape.lineTo(0, 1.9);
      triShape.closePath();
      const triGeo = new THREE.ExtrudeGeometry(triShape, {
        depth: 3.6,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.08,
        bevelSegments: 2,
      });
      triGeo.center();
      const roof = new THREE.Mesh(triGeo, mat(0x2563eb, 0.42, 0.16));
      roof.position.y = 3.62;
      tagStage(roof, 2);

      const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 16), mat(0xfbbf24, 0.25, 0.62));
      clock.rotation.x = Math.PI / 2;
      clock.position.set(0, 3.4, 1.85);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.12), winMat);
      win.position.set(0, 1.5, 1.65);
      tagStage([clock, win], 3);

      group.add(plinth, body, colGroup, roof, clock, win);
      break;
    }

    case 'sports_court_m4': {
      const pShape = new THREE.Shape();
      pShape.moveTo(-2.6, -1.65);
      pShape.lineTo(1.75, -1.65);
      pShape.lineTo(2.6, 1.65);
      pShape.lineTo(-1.75, 1.65);
      pShape.closePath();
      const courtGeo = new THREE.ExtrudeGeometry(pShape, { depth: 0.26, bevelEnabled: false });
      courtGeo.rotateX(Math.PI / 2);
      const court = new THREE.Mesh(courtGeo, mat(0x0284c7, 0.66));
      court.position.y = 0.26;
      tagStage(court, 0);

      const midLine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 3.1), mat(0xffffff, 0.6));
      midLine.position.y = 0.28;
      tagStage(midLine, 1);

      const hoopsGroup = new THREE.Group();
      const poleMat = mat(0x475569, 0.38, 0.6);
      for (const sx of [-1.85, 1.85]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.05, 8), poleMat);
        pole.position.set(sx, 1.18, sx > 0 ? 0.25 : -0.25);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.98), mat(0xf8fafc, 0.38));
        board.position.set(sx > 0 ? sx - 0.12 : sx + 0.12, 1.98, sx > 0 ? 0.25 : -0.25);
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 16), mat(0xea580c, 0.4));
        hoop.rotation.x = Math.PI / 2;
        hoop.position.set(sx > 0 ? sx - 0.32 : sx + 0.32, 1.78, sx > 0 ? 0.25 : -0.25);
        hoopsGroup.add(pole, board, hoop);
      }
      tagStage(hoopsGroup, 2);

      const athlete1 = createCartoonCitizen(0xef4444, 0x1e293b);
      athlete1.position.set(-0.6, 0.26, 0.3);
      athlete1.name = 'athleteBounce1';
      const athlete2 = createCartoonCitizen(0xf59e0b, 0x1e293b);
      athlete2.position.set(0.75, 0.26, -0.35);
      athlete2.name = 'athleteBounce2';
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), mat(0xf97316, 0.55));
      ball.position.set(0, 0.65, 0);
      ball.name = 'athleteBounce1';
      tagStage([athlete1, athlete2, ball], 3);

      group.add(court, midLine, hoopsGroup, athlete1, athlete2, ball);
      break;
    }

    case 'museum_m5': {
      const steps = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.32, 4.1), mat(0xe2e8f0, 0.8));
      steps.position.y = 0.16;
      tagStage(steps, 0);

      const hall = new THREE.Mesh(new THREE.BoxGeometry(4.45, 2.05, 3.25), mat(0xf1f5f9, 0.7));
      hall.position.y = 1.34;
      const entrance = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.5, 0.2), winMat);
      entrance.position.set(0, 1.08, 1.64);
      tagStage([hall, entrance], 1);

      const trapShape = new THREE.Shape();
      trapShape.moveTo(-2.55, 0);
      trapShape.lineTo(2.55, 0);
      trapShape.lineTo(1.38, 1.48);
      trapShape.lineTo(-1.38, 1.48);
      trapShape.closePath();
      const trapGeo = new THREE.ExtrudeGeometry(trapShape, {
        depth: 3.45,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.08,
      });
      trapGeo.center();
      const roof = new THREE.Mesh(trapGeo, mat(0xd97706, 0.36, 0.35));
      roof.position.y = 3.06;
      tagStage(roof, 2);

      const skylight = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.28, 1.85), mat(0x38bdf8, 0.12, 0.45));
      skylight.position.y = 3.9;
      tagStage(skylight, 3);

      group.add(steps, hall, entrance, roof, skylight);
      break;
    }

    case 'fountain_m6': {
      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.24, 24), mat(0xe2e8f0, 0.82));
      plaza.position.y = 0.12;
      tagStage(plaza, 0);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.23, 12, 28), mat(0xf8fafc, 0.6));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.46;
      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(1.88, 1.88, 0.3, 24),
        mat(0x0ea5e9, 0.1, 0.2, { transparent: true, opacity: 0.88 })
      );
      water.position.y = 0.38;
      tagStage([rim, water], 1);

      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 1.6, 14), mat(0xf1f5f9, 0.58));
      pedestal.position.y = 1.08;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.44, 0.38, 18), mat(0xf8fafc, 0.55));
      bowl.position.y = 1.68;
      tagStage([pedestal, bowl], 2);

      const sprayGroup = buildFountainSpray(20, 1.35, 1.55);
      sprayGroup.position.y = 1.88;
      const ripple = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.82, 24),
        mat(0xe0f2fe, 0.2, 0.1, { transparent: true, opacity: 0.65, side: THREE.DoubleSide })
      );
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.y = 0.55;
      ripple.name = 'waterRipple';
      tagStage([sprayGroup, ripple], 3);

      group.add(plaza, rim, water, pedestal, bowl, sprayGroup, ripple);
      break;
    }

    case 'diamond_plaza_m7': {
      const rhShape = new THREE.Shape();
      rhShape.moveTo(0, -2.55);
      rhShape.lineTo(2.15, 0);
      rhShape.lineTo(0, 2.55);
      rhShape.lineTo(-2.15, 0);
      rhShape.closePath();
      const plazaGeo = new THREE.ExtrudeGeometry(rhShape, { depth: 0.26, bevelEnabled: false });
      plazaGeo.rotateX(Math.PI / 2);
      const plaza = new THREE.Mesh(plazaGeo, mat(0xfda4af, 0.64));
      plaza.position.y = 0.26;
      tagStage(plaza, 0);

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.98, 0.68, 4), mat(0xf8fafc, 0.62));
      ped.position.y = 0.6;
      tagStage(ped, 1);

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.98, 0),
        mat(0xe11d48, 0.14, 0.58, { emissive: 0xf43f5e, emissiveIntensity: 0.24 })
      );
      crystal.position.y = 2.12;
      crystal.scale.set(0.85, 1.38, 0.85);
      crystal.name = 'spinCrystal';
      tagStage(crystal, 2);

      const bollards = new THREE.Group();
      for (const [bx, bz] of [
        [0, -2.12],
        [1.78, 0],
        [0, 2.12],
        [-1.78, 0],
      ]) {
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.68, 8), mat(0xfbbf24, 0.32, 0.58));
        bol.position.set(bx, 0.58, bz);
        bollards.add(bol);
      }
      tagStage(bollards, 3);

      group.add(plaza, ped, crystal, bollards);
      break;
    }

    case 'city_park_m8': {
      const mainLawn = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.22, 4.5), mat(0x22c55e, 0.84));
      mainLawn.position.y = 0.11;
      const pond = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.12, 20), mat(0x0ea5e9, 0.1, 0.2));
      pond.position.set(-1.1, 0.2, 0.4);
      tagStage([mainLawn, pond], 0);

      const gazGroup = new THREE.Group();
      const gazBase = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.08, 0.26, 6), mat(0xfef3c7, 0.76));
      gazBase.position.set(1.25, 0.34, -0.5);
      gazGroup.add(gazBase);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 6), mat(0xffffff, 0.65));
        p.position.set(1.25 + Math.cos(ang) * 0.82, 0.98, -0.5 + Math.sin(ang) * 0.82);
        gazGroup.add(p);
      }
      tagStage(gazGroup, 1);

      const gazRoof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.95, 6), mat(0x16a34a, 0.48));
      gazRoof.position.set(1.25, 1.9, -0.5);
      tagStage(gazRoof, 2);

      const tr1 = createCartoonTree('pine', 0.8);
      tr1.position.set(-1.88, 0.22, -1.35);
      const tr2 = createCartoonTree('blossom', 0.72);
      tr2.position.set(1.88, 0.22, 1.3);
      const tr3 = createCartoonTree('round', 0.6);
      tr3.position.set(-0.2, 0.22, -1.48);
      tagStage([tr1, tr2, tr3], 3);

      group.add(mainLawn, pond, gazGroup, gazRoof, tr1, tr2, tr3);
      break;
    }

    case 'road_hub_m9': {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.2, 4.9), mat(0x475569, 0.86));
      pad.position.y = 0.1;
      tagStage(pad, 0);

      const lineMat = mat(0xfacc15, 0.5);
      const laneH = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.04, 0.16), lineMat);
      laneH.position.y = 0.21;
      const laneV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 4.6), lineMat);
      laneV.position.y = 0.21;
      tagStage([laneH, laneV], 1);

      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.17, 8, 24, Math.PI), mat(0x38bdf8, 0.32, 0.38));
      arch.position.set(0, 0.26, 0);
      tagStage(arch, 2);

      const lights = new THREE.Group();
      for (const [tx, tz] of [
        [-1.85, -1.65],
        [1.85, 1.65],
      ]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.35, 8), mat(0x334155, 0.4, 0.6));
        pole.position.set(tx, 1.28, tz);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.82, 0.34), mat(0x1e293b, 0.5));
        box.position.set(tx, 2.24, tz);
        const greenLight = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 8, 8),
          mat(0x22c55e, 0.2, 0.1, { emissive: 0x22c55e, emissiveIntensity: 0.75 })
        );
        greenLight.position.set(tx, 2.02, tz + 0.16);
        lights.add(pole, box, greenLight);
      }
      tagStage(lights, 3);

      group.add(pad, laneH, laneV, arch, lights);
      break;
    }

    case 'architect_tower_m10': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.46, 4.7), mat(0xe2e8f0, 0.78));
      base.position.y = 0.23;
      tagStage(base, 0);

      const lower = new THREE.Mesh(new THREE.BoxGeometry(4.45, 2.15, 3.45), mat(0x1d4ed8, 0.42, 0.22));
      lower.position.y = 1.54;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.65, 2.45), mat(0x3b82f6, 0.34, 0.3));
      upper.position.y = 3.86;
      tagStage([lower, upper], 1);

      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.8, 4), mat(0xf59e0b, 0.26, 0.68));
      crown.rotation.y = Math.PI / 4;
      crown.position.y = 6.02;
      tagStage(crown, 2);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.11, 10, 28), mat(0xfbbf24, 0.22, 0.82));
      ring.position.y = 5.3;
      ring.name = 'spinCrystal';
      tagStage(ring, 3);

      group.add(base, lower, upper, crown, ring);
      break;
    }
  }

  enableShadows(group);
  return group;
}

/** Creates placeable 3D models for all 9 Shop Item categories */
export function createShopItemModel(category: ShopItemCategory): THREE.Group {
  const group = new THREE.Group();
  const winMat = getWindowMaterial();

  switch (category) {
    case 'house': {
      const walls = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.55, 1.85), mat(0xfde68a, 0.74));
      walls.position.y = 0.775;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.15, 4), mat(0xea580c, 0.48));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 2.1;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.82, 0.1), mat(0x9a3412, 0.74));
      door.position.set(0, 0.41, 0.94);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.1), winMat);
      win.position.set(0.62, 0.95, 0.94);
      group.add(walls, roof, door, win);
      break;
    }

    case 'tree': {
      const t1 = createCartoonTree('round', 0.94);
      const t2 = createCartoonTree('pine', 0.74);
      t2.position.set(0.85, 0, 0.45);
      const t3 = createCartoonTree('blossom', 0.66);
      t3.position.set(-0.78, 0, 0.5);
      group.add(t1, t2, t3);
      break;
    }

    case 'bridge': {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.22, 1.5), mat(0xb45309, 0.76));
      deck.position.y = 0.7;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.18, 10, 20, Math.PI), mat(0xd97706, 0.68));
      arch.position.y = 0.05;
      for (const rz of [-0.68, 0.68]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.44, 0.1), mat(0xfef3c7, 0.68));
        rail.position.set(0, 1.02, rz);
        group.add(rail);
      }
      group.add(deck, arch);
      break;
    }

    case 'shop': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.85, 2.05), mat(0xfce7f3, 0.72));
      body.position.y = 0.925;
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 0.78), mat(0xdb2777, 0.52));
      awning.position.set(0, 1.42, 1.22);
      awning.rotation.x = 0.25;
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.46, 0.16), mat(0xf59e0b, 0.35, 0.2));
      sign.position.set(0, 2.08, 0.92);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.88, 0.1), winMat);
      win.position.set(0, 0.74, 1.05);
      group.add(body, awning, sign, win);
      break;
    }

    case 'car': {
      const car = createCartoonCar(0x0284c7);
      group.add(car);
      break;
    }

    case 'lamp': {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 2.38, 8), mat(0x334155, 0.38, 0.65));
      pole.position.y = 1.19;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.08), mat(0x334155, 0.38, 0.65));
      arm.position.set(0.28, 2.3, 0);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        mat(0xfef08a, 0.15, 0.1, { emissive: 0xfacc15, emissiveIntensity: 0.8 })
      );
      bulb.position.set(0.56, 2.16, 0);
      group.add(pole, arm, bulb);
      break;
    }

    case 'park': {
      const grass = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.18, 2.85), mat(0x22c55e, 0.84));
      grass.position.y = 0.09;
      const tree = createCartoonTree('blossom', 0.72);
      tree.position.set(-0.72, 0.18, -0.65);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.25, 0.42), mat(0xb45309, 0.74));
      bench.position.set(0.65, 0.3, 0.65);
      const flowers = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.22, 12), mat(0xf43f5e, 0.74));
      flowers.position.set(0.7, 0.26, -0.6);
      group.add(grass, tree, bench, flowers);
      break;
    }

    case 'fountain': {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.38, 0.4, 20), mat(0xe2e8f0, 0.62));
      basin.position.y = 0.2;
      const water = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.22, 20), mat(0x0ea5e9, 0.12, 0.2));
      water.position.y = 0.32;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.05, 12), mat(0xf8fafc, 0.58));
      spire.position.y = 0.78;
      const spray = buildFountainSpray(10, 0.82, 0.95);
      spray.position.y = 1.3;
      group.add(basin, water, spire, spray);
      break;
    }

    case 'school': {
      const main = new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.05, 2.25), mat(0xe0e7ff, 0.72));
      main.position.y = 1.025;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.36, 2.45), mat(0x4f46e5, 0.44, 0.2));
      roof.position.y = 2.2;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.45, 0.98), mat(0xc7d2fe, 0.68));
      tower.position.set(0, 2.9, 0);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.88, 4), mat(0x4338ca, 0.44));
      spire.rotation.y = Math.PI / 4;
      spire.position.set(0, 4.02, 0);
      const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14), mat(0xfbbf24, 0.28, 0.55));
      clock.rotation.x = Math.PI / 2;
      clock.position.set(0, 3.0, 0.52);
      const winL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.1), winMat);
      winL.position.set(-1.05, 1.1, 1.15);
      const winR = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.1), winMat);
      winR.position.set(1.05, 1.1, 1.15);
      group.add(main, roof, tower, spire, clock, winL, winR);
      break;
    }
  }

  enableShadows(group);
  return group;
}
