import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MISSION_DEFINITIONS, SHOP_ITEMS } from '../data/catalog';
import { PlacedItem, ShopItem } from '../types';
import {
  createCartoonBird,
  createCartoonCar,
  createCartoonCitizen,
  createCartoonCloud,
  createCartoonSailboat,
  createCartoonTree,
  createConstructionCrane,
  createCrosswalkTexture,
  createFerrisWheel,
  createGrassTexture,
  createMissionBuilding,
  createMissionPlotMarker,
  createShopItemModel,
} from './proceduralModels';

interface CityScene3DProps {
  completedMissions: number[];
  placedItems: PlacedItem[];
  buildingMissionId: number | null;
  placingItem: ShopItem | null;
  placingRotation: number;
  selectedPlacedId: string | null;
  lowGraphics: boolean;
  animationsEnabled: boolean;
  cameraCommand: {
    type: 'reset' | 'zoomIn' | 'zoomOut' | 'rotateLeft' | 'rotateRight' | 'focus';
    target?: [number, number];
    seq: number;
  } | null;
  onSelectMissionPlot: (missionId: number) => void;
  onSelectPlacedItem: (item: PlacedItem | null) => void;
  onPlaceShopItem: (x: number, z: number) => void;
  onConstructionFinished: () => void;
}

// Reusable math objects outside animation loop (zero GC churn)
const _mouse = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export const CityScene3D: React.FC<CityScene3DProps> = ({
  completedMissions,
  placedItems,
  buildingMissionId,
  placingItem,
  placingRotation,
  selectedPlacedId,
  lowGraphics,
  animationsEnabled,
  cameraCommand,
  onSelectMissionPlot,
  onSelectPlacedItem,
  onPlaceShopItem,
  onConstructionFinished,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const propsRef = useRef({
    completedMissions,
    placedItems,
    buildingMissionId,
    placingItem,
    placingRotation,
    selectedPlacedId,
    lowGraphics,
    animationsEnabled,
    onSelectMissionPlot,
    onSelectPlacedItem,
    onPlaceShopItem,
    onConstructionFinished,
  });
  propsRef.current = {
    completedMissions,
    placedItems,
    buildingMissionId,
    placingItem,
    placingRotation,
    selectedPlacedId,
    lowGraphics,
    animationsEnabled,
    onSelectMissionPlot,
    onSelectPlacedItem,
    onPlaceShopItem,
    onConstructionFinished,
  };

  const sceneHandlesRef = useRef<{
    syncBuildings?: () => void;
    syncPlacedItems?: () => void;
    syncPlacementGhost?: () => void;
    syncSelectionRing?: () => void;
    startConstruction?: (missionId: number) => void;
    applyCameraCommand?: (cmd: NonNullable<CityScene3DProps['cameraCommand']>) => void;
    applyGraphicsSettings?: () => void;
  }>({});

  const isValidPlacementSpot = (x: number, z: number, footprint: number): boolean => {
    if (x < -19 || x > 18 || z < -21 || z > 18) return false;
    if (x > 15.8) return false;
    const onRoadX = Math.abs(x - -5) < 1.9 || Math.abs(x - 5) < 1.9;
    const onRoadZ = Math.abs(z - -4.5) < 1.9 || Math.abs(z - 5.5) < 1.9;
    if (onRoadX || onRoadZ) return false;

    for (const m of MISSION_DEFINITIONS) {
      const [mx, mz] = m.plotPosition;
      const [mw, md] = m.plotSize;
      if (Math.abs(x - mx) < mw / 2 + footprint * 0.65 && Math.abs(z - mz) < md / 2 + footprint * 0.65) {
        return false;
      }
    }

    for (const item of propsRef.current.placedItems) {
      const def = SHOP_ITEMS.find((s) => s.id === item.shopItemId);
      const otherRadius = def?.footprint ?? 1.8;
      if (Math.hypot(x - item.x, z - item.z) < (footprint + otherRadius) * 0.72) {
        return false;
      }
    }
    return true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !propsRef.current.lowGraphics,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    const maxDpr = isTouchDevice ? 1.5 : 2;
    renderer.setPixelRatio(
      isSoftwareGl || propsRef.current.lowGraphics ? 1 : Math.min(window.devicePixelRatio, maxDpr)
    );
    renderer.shadowMap.enabled = !isSoftwareGl && !propsRef.current.lowGraphics;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xcbeeff);
    scene.background = skyColor;
    scene.fog = new THREE.Fog(0xcbeeff, 58, 128);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.5,
      260
    );
    const defaultCamPos = new THREE.Vector3(31, 27, 32);
    const defaultTarget = new THREE.Vector3(0, 0, -1);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 13;
    controls.maxDistance = 68;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.screenSpacePanning = false;
    controls.update();

    let camTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    controls.addEventListener('start', () => {
      camTransition = null;
    });

    // Warm sunlight + cool sky/ground fill + crisp rim light
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x4d7c0f, 0.88);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff7ed, 1.55);
    sun.position.set(28, 42, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(isTouchDevice ? 512 : 1024, isTouchDevice ? 512 : 1024);
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 28;
    sun.shadow.camera.bottom = -28;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 105;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xbae6fd, 0.45);
    rim.position.set(-25, 16, -24);
    scene.add(rim);

    // --- Ground & Perimeter Rolling Hills ---
    const grassTex = createGrassTexture();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92, metalness: 0.0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const hillMat = new THREE.MeshStandardMaterial({ color: 0x5bb552, roughness: 0.9 });
    const hillConfigs: [number, number, number, number][] = [
      [-34, -26, 14, 4.5],
      [-36, 4, 13, 3.8],
      [-28, 30, 15, 4.2],
      [2, 34, 16, 4.0],
      [32, 28, 15, 4.8],
      [36, -12, 14, 4.5],
      [18, -36, 16, 5.2],
      [-12, -36, 14, 4.6],
    ];
    for (const [hx, hz, hr, hh] of hillConfigs) {
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(hr, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        hillMat
      );
      hill.scale.set(1.2, hh / hr, 1.0);
      hill.position.set(hx, -0.3, hz);
      hill.receiveShadow = true;
      scene.add(hill);
    }

    // --- Sparkling Animated River + Shimmer Bands + Gliding Sailboat ---
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.14,
      metalness: 0.18,
    });
    const river = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 150), riverMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(20.5, 0.03, 0);
    scene.add(river);

    const riverWaves: THREE.Mesh[] = [];
    const waveMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 10; i++) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.8), waveMat);
      w.rotation.x = -Math.PI / 2;
      w.position.set(18.8 + (i % 3) * 1.65, 0.055, -30 + i * 6.5);
      scene.add(w);
      riverWaves.push(w);
    }

    const sailboat = createCartoonSailboat();
    sailboat.position.set(20.6, 0.04, -18);
    sailboat.rotation.y = -Math.PI / 2;
    scene.add(sailboat);

    const scenicBridge = createShopItemModel('bridge');
    scenicBridge.scale.set(2.3, 1.4, 1.8);
    scenicBridge.position.set(20.5, 0.02, 5.5);
    scene.add(scenicBridge);

    // Scenic Lakeside Park: Spinning Ferris Wheel + Live Flowing Scenic Fountain!
    const ferrisWheel = createFerrisWheel(1.18);
    ferrisWheel.position.set(26.5, 0, -9);
    ferrisWheel.rotation.y = -Math.PI / 5;
    scene.add(ferrisWheel);
    const ferrisRotor = ferrisWheel.getObjectByName('ferrisWheelRotor');
    const ferrisGondolas: THREE.Object3D[] = [];
    ferrisRotor?.children.forEach((ch) => {
      if (ch.name === 'ferrisGondola') ferrisGondolas.push(ch);
    });

    const lakesideFountain = createShopItemModel('fountain');
    lakesideFountain.scale.setScalar(1.2);
    lakesideFountain.position.set(14.8, 0, -14.2);
    scene.add(lakesideFountain);

    // --- Playable City Road Grid ---
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.86 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
    const dashMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 });

    const roadSpecs: [number, number, number, number][] = [
      [-5, -1, 2.5, 34],
      [5, -1, 2.5, 34],
      [0, -4.5, 32, 2.5],
      [0, 5.5, 32, 2.5],
    ];
    for (const [rx, rz, rw, rd] of roadSpecs) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.55, 0.05, rd + 0.55), curbMat);
      curb.position.set(rx, 0.025, rz);
      curb.receiveShadow = true;
      const road = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.06, rd), roadMat);
      road.position.set(rx, 0.045, rz);
      road.receiveShadow = true;
      scene.add(curb, road);
    }

    for (let z = -15; z <= 13; z += 2.6) {
      if (Math.abs(z - -4.5) < 1.6 || Math.abs(z - 5.5) < 1.6) continue;
      for (const rx of [-5, 5]) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 1.1), dashMat);
        dash.position.set(rx, 0.085, z);
        scene.add(dash);
      }
    }
    for (let x = -14; x <= 14; x += 2.6) {
      if (Math.abs(x - -5) < 1.6 || Math.abs(x - 5) < 1.6) continue;
      for (const rz of [-4.5, 5.5]) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.14), dashMat);
        dash.position.set(x, 0.085, rz);
        scene.add(dash);
      }
    }

    const cwTex = createCrosswalkTexture();
    const cwMat = new THREE.MeshBasicMaterial({ map: cwTex });
    for (const cx of [-5, 5]) {
      for (const cz of [-4.5, 5.5]) {
        const cw = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.9), cwMat);
        cw.rotation.x = -Math.PI / 2;
        cw.position.set(cx, 0.088, cz + 1.5);
        scene.add(cw);
      }
    }

    // --- Swaying Trees (Cached sway pivots for fast mobile loop) ---
    const swayPivots: { pivot: THREE.Object3D; offset: number }[] = [];
    const treeRing: [number, number, 'round' | 'pine' | 'blossom', number][] = [
      [-18, -17, 'pine', 1.1],
      [-21, -11, 'round', 1.2],
      [-19, -4, 'blossom', 1.0],
      [-21, 3, 'round', 1.15],
      [-18, 12, 'pine', 1.05],
      [-15, 19, 'blossom', 1.12],
      [-6, 20, 'pine', 1.1],
      [6, 20, 'round', 1.0],
      [14, 18, 'pine', 1.15],
      [15.5, -18, 'blossom', 1.05],
      [14, -22, 'pine', 1.25],
      [-12, -22, 'round', 1.15],
      [25.5, 14, 'pine', 1.2],
      [26, 2, 'round', 1.15],
      [25, -18, 'pine', 1.3],
      [-24, 17, 'round', 1.25],
      [-25, -19, 'pine', 1.3],
    ];
    treeRing.forEach(([tx, tz, variant, sc], idx) => {
      const tree = createCartoonTree(variant, sc);
      tree.position.set(tx, 0, tz);
      scene.add(tree);
      const sway = tree.getObjectByName('swayPart');
      if (sway) swayPivots.push({ pivot: sway, offset: idx * 0.7 });
    });

    // --- Drifting Fluffy Clouds + Flapping Cartoon Birds ---
    const clouds: { obj: THREE.Group; speed: number; baseY: number }[] = [];
    const cloudCoords: [number, number, number, number][] = [
      [-24, 16, -20, 1.3],
      [8, 18, -26, 1.5],
      [26, 15.5, -4, 1.15],
      [-18, 17, 14, 1.25],
      [14, 19, 18, 1.4],
    ];
    cloudCoords.forEach(([cx, cy, cz, sc], idx) => {
      const c = createCartoonCloud(sc);
      c.position.set(cx, cy, cz);
      scene.add(c);
      clouds.push({ obj: c, speed: 0.45 + idx * 0.12, baseY: cy });
    });

    const birds: { obj: THREE.Group; wingL: THREE.Object3D | null; wingR: THREE.Object3D | null; radius: number; speed: number; phase: number; height: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const b = createCartoonBird();
      scene.add(b);
      birds.push({
        obj: b,
        wingL: b.getObjectByName('wingL') ?? null,
        wingR: b.getObjectByName('wingR') ?? null,
        radius: 13 + i * 4.5,
        speed: 0.22 + i * 0.05,
        phase: i * 1.6,
        height: 11.5 + i * 1.4,
      });
    }

    // --- Bidirectional Moving Cartoon Cars with Spinning Wheels ---
    interface CarAgent {
      mesh: THREE.Group;
      wheels: THREE.Object3D[];
      chassis: THREE.Object3D | null;
      t: number;
      speed: number;
      direction: 1 | -1;
      laneOffset: number;
    }
    const carAgents: CarAgent[] = [];
    const carGroup = new THREE.Group();
    scene.add(carGroup);

    const addTrafficCar = (color: number, startT: number, speed: number, direction: 1 | -1 = 1) => {
      const mesh = createCartoonCar(color);
      mesh.scale.setScalar(0.88);
      carGroup.add(mesh);
      const wheels: THREE.Object3D[] = [];
      mesh.traverse((o) => {
        if (o.name === 'carWheel') wheels.push(o);
      });
      carAgents.push({
        mesh,
        wheels,
        chassis: mesh.getObjectByName('carChassis') ?? null,
        t: startT,
        speed,
        direction,
        laneOffset: direction === 1 ? 0.54 : -0.54,
      });
    };
    addTrafficCar(0xef4444, 0.05, 0.055, 1);
    addTrafficCar(0x3b82f6, 0.38, 0.048, 1);
    addTrafficCar(0xf59e0b, 0.72, 0.052, 1);
    addTrafficCar(0x10b981, 0.22, 0.044, -1);
    addTrafficCar(0x8b5cf6, 0.65, 0.05, -1);

    // --- Articulated Walking City Citizens (8 residents with swinging arms & legs!) ---
    interface CitizenAgent {
      mesh: THREE.Group;
      legL: THREE.Object3D | null;
      legR: THREE.Object3D | null;
      armL: THREE.Object3D | null;
      armR: THREE.Object3D | null;
      axis: 'x' | 'z';
      fixedCoord: number;
      min: number;
      max: number;
      pos: number;
      dir: number;
      speed: number;
      phase: number;
    }
    const citizens: CitizenAgent[] = [];
    const citizenSpecs: [number, 'x' | 'z', number, number, number, number][] = [
      [0xec4899, 'x', -2.85, -12, 12, 1.55],
      [0x10b981, 'x', 7.15, -12, 12, 1.35],
      [0x6366f1, 'z', -6.65, -13, 11, 1.45],
      [0xf97316, 'z', 6.65, -12, 12, 1.6],
      [0x14b8a6, 'x', -6.15, -10, 10, 1.25],
      [0xeab308, 'z', -3.35, -3, 4, 1.15],
      [0xef4444, 'z', 3.35, -3, 4, 1.3],
      [0x06b6d4, 'x', 3.85, -3.5, 3.5, 1.2],
    ];
    citizenSpecs.forEach(([col, axis, fixed, min, max, speed], i) => {
      const mesh = createCartoonCitizen(col);
      scene.add(mesh);
      citizens.push({
        mesh,
        legL: mesh.getObjectByName('legL') ?? null,
        legR: mesh.getObjectByName('legR') ?? null,
        armL: mesh.getObjectByName('armL') ?? null,
        armR: mesh.getObjectByName('armR') ?? null,
        axis,
        fixedCoord: fixed,
        min,
        max,
        pos: min + ((max - min) * (i + 1)) / 9,
        dir: i % 2 === 0 ? 1 : -1,
        speed,
        phase: i * 1.1,
      });
    });

    // --- Cached Dynamic Animated Object References (avoids per-frame scene.traverse!) ---
    interface DynamicAnimatedRefs {
      fountains: THREE.Object3D[];
      ripples: THREE.Object3D[];
      badges: THREE.Object3D[];
      crystals: THREE.Object3D[];
      athletes1: THREE.Object3D[];
      athletes2: THREE.Object3D[];
      dynamicSways: { pivot: THREE.Object3D; offset: number }[];
    }
    const animRefs: DynamicAnimatedRefs = {
      fountains: [],
      ripples: [],
      badges: [],
      crystals: [],
      athletes1: [],
      athletes2: [],
      dynamicSways: [],
    };

    const missionGroup = new THREE.Group();
    scene.add(missionGroup);
    const placedGroup = new THREE.Group();
    scene.add(placedGroup);

    const clickableTargets: THREE.Object3D[] = [];
    const missionMeshes = new Map<number, THREE.Group>();

    // Active Construction Crane (also acts as ambient job-site crane next to next unbuilt mission!)
    const crane = createConstructionCrane();
    const craneJib = crane.getObjectByName('craneJib') ?? null;
    const craneTrolley = crane.getObjectByName('craneTrolley') ?? null;
    const craneHook = crane.getObjectByName('craneHook') ?? null;
    scene.add(crane);

    // Selection ring for inspecting/rotating/moving placed shop items
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 1.58, 28),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.14;
    selectionRing.visible = false;
    scene.add(selectionRing);

    // 3D celebratory star burst & construction dust particles
    const starBurstGroup = new THREE.Group();
    scene.add(starBurstGroup);
    const starParticles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number; maxLife: number }[] = [];

    const spawn3DStarBurst = (x: number, z: number) => {
      const starGeo = new THREE.OctahedronGeometry(0.32, 0);
      const colors = [0xfacc15, 0xf59e0b, 0x38bdf8, 0xf43f5e, 0x4ade80];
      for (let i = 0; i < 18; i++) {
        const m = new THREE.Mesh(
          starGeo,
          new THREE.MeshStandardMaterial({
            color: colors[i % colors.length],
            emissive: colors[i % colors.length],
            emissiveIntensity: 0.45,
            roughness: 0.25,
          })
        );
        m.position.set(x, 2.2, z);
        starBurstGroup.add(m);
        const ang = (i / 18) * Math.PI * 2;
        starParticles.push({
          mesh: m,
          vel: new THREE.Vector3(
            Math.cos(ang) * (2.5 + Math.random() * 2.5),
            5.5 + Math.random() * 3.5,
            Math.sin(ang) * (2.5 + Math.random() * 2.5)
          ),
          life: 1.6,
          maxLife: 1.6,
        });
      }
    };

    const spawnDustPuff = (x: number, z: number) => {
      const geo = new THREE.DodecahedronGeometry(0.28, 0);
      const dustMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 });
      for (let i = 0; i < 8; i++) {
        const m = new THREE.Mesh(geo, dustMat);
        const ang = (i / 8) * Math.PI * 2;
        m.position.set(x + Math.cos(ang) * 1.4, 0.35, z + Math.sin(ang) * 1.4);
        starBurstGroup.add(m);
        starParticles.push({
          mesh: m,
          vel: new THREE.Vector3(Math.cos(ang) * 1.8, 2.4 + Math.random() * 1.2, Math.sin(ang) * 1.8),
          life: 0.75,
          maxLife: 0.75,
        });
      }
    };

    // Staged 4-phase construction state
    let constructionAnim: {
      missionId: number;
      targetGroup: THREE.Group;
      stages: THREE.Object3D[][];
      elapsed: number;
      duration: number;
      lastStageFired: number;
      burstFired: boolean;
    } | null = null;

    const refreshDynamicAnimRefs = () => {
      animRefs.fountains = [];
      animRefs.ripples = [];
      animRefs.badges = [];
      animRefs.crystals = [];
      animRefs.athletes1 = [];
      animRefs.athletes2 = [];
      animRefs.dynamicSways = [];

      const scan = (root: THREE.Object3D) => {
        root.traverse((obj) => {
          if (obj.name === 'fountainWater') animRefs.fountains.push(obj);
          else if (obj.name === 'waterRipple') animRefs.ripples.push(obj);
          else if (obj.name === 'floatingBadge') animRefs.badges.push(obj);
          else if (obj.name === 'spinCrystal') animRefs.crystals.push(obj);
          else if (obj.name === 'athleteBounce1') animRefs.athletes1.push(obj);
          else if (obj.name === 'athleteBounce2') animRefs.athletes2.push(obj);
          else if (obj.name === 'swayPart') {
            animRefs.dynamicSways.push({ pivot: obj, offset: animRefs.dynamicSways.length * 0.9 });
          }
        });
      };
      scan(lakesideFountain);
      scan(missionGroup);
      scan(placedGroup);
    };

    const positionAmbientCrane = () => {
      if (constructionAnim) return;
      const completed = propsRef.current.completedMissions;
      const nextUnbuilt = MISSION_DEFINITIONS.find((m) => !completed.includes(m.id));
      if (nextUnbuilt) {
        const [px, pz] = nextUnbuilt.plotPosition;
        crane.position.set(px + nextUnbuilt.plotSize[0] * 0.56, 0, pz - nextUnbuilt.plotSize[1] * 0.36);
        crane.visible = true;
      } else {
        crane.visible = false;
      }
    };

    const rebuildClickables = () => {
      clickableTargets.length = 0;
      missionGroup.children.forEach((ch) => {
        if (ch.userData.isProxy) clickableTargets.push(ch);
      });
      placedGroup.children.forEach((ch) => {
        if (ch.userData.isProxy) clickableTargets.push(ch);
      });
    };

    const syncBuildings = () => {
      while (missionGroup.children.length > 0) {
        missionGroup.remove(missionGroup.children[0]);
      }
      missionMeshes.clear();

      const completed = propsRef.current.completedMissions;
      const nextId = MISSION_DEFINITIONS.find((m) => !completed.includes(m.id))?.id ?? 10;

      for (const m of MISSION_DEFINITIONS) {
        const [px, pz] = m.plotPosition;
        const [pw, pd] = m.plotSize;
        const isDone = completed.includes(m.id);

        if (isDone) {
          const building = createMissionBuilding(m.buildingType);
          building.position.set(px, 0, pz);
          building.userData.missionId = m.id;
          missionGroup.add(building);
          missionMeshes.set(m.id, building);
        } else {
          const marker = createMissionPlotMarker(m.id, pw, pd, m.id === nextId);
          marker.position.set(px, 0, pz);
          marker.userData.missionId = m.id;
          missionGroup.add(marker);
          missionMeshes.set(m.id, marker);
        }

        const proxy = new THREE.Mesh(
          new THREE.BoxGeometry(pw, 3.4, pd),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        proxy.position.set(px, 1.7, pz);
        proxy.userData.missionId = m.id;
        proxy.userData.isProxy = true;
        missionGroup.add(proxy);
      }

      rebuildClickables();
      refreshDynamicAnimRefs();
      positionAmbientCrane();
    };

    let extraTrafficCars = 0;
    const syncPlacedItems = () => {
      while (placedGroup.children.length > 0) {
        placedGroup.remove(placedGroup.children[0]);
      }

      let carCount = 0;
      for (const item of propsRef.current.placedItems) {
        if (item.category === 'car') {
          carCount++;
          continue;
        }
        const model = createShopItemModel(item.category);
        model.position.set(item.x, 0, item.z);
        model.rotation.y = item.rotation;
        placedGroup.add(model);

        const def = SHOP_ITEMS.find((s) => s.id === item.shopItemId);
        const radius = def?.footprint ?? 2.0;
        const proxy = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, 2.8, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        proxy.position.set(item.x, 1.4, item.z);
        proxy.userData.placedInstanceId = item.instanceId;
        proxy.userData.isProxy = true;
        placedGroup.add(proxy);
      }

      const extraColors = [0x06b6d4, 0xf43f5e, 0x84cc16, 0x0ea5e9];
      while (extraTrafficCars < carCount) {
        addTrafficCar(
          extraColors[extraTrafficCars % extraColors.length],
          Math.random(),
          0.048 + Math.random() * 0.015,
          extraTrafficCars % 2 === 0 ? 1 : -1
        );
        extraTrafficCars++;
      }

      rebuildClickables();
      refreshDynamicAnimRefs();
      syncSelectionRing();
    };

    const syncSelectionRing = () => {
      const selId = propsRef.current.selectedPlacedId;
      if (!selId) {
        selectionRing.visible = false;
        return;
      }
      const found = propsRef.current.placedItems.find((i) => i.instanceId === selId);
      if (!found || found.category === 'car') {
        selectionRing.visible = false;
        return;
      }
      const def = SHOP_ITEMS.find((s) => s.id === found.shopItemId);
      selectionRing.position.set(found.x, 0.14, found.z);
      selectionRing.scale.setScalar((def?.footprint ?? 2.0) * 0.68);
      selectionRing.visible = true;
    };

    // --- Placement Mode 3D Preview Ghost ---
    const ghostContainer = new THREE.Group();
    ghostContainer.visible = false;
    scene.add(ghostContainer);

    const ghostRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.48, 28),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
    );
    ghostRing.rotation.x = -Math.PI / 2;
    ghostRing.position.y = 0.12;
    ghostContainer.add(ghostRing);

    let ghostModel: THREE.Group | null = null;
    let ghostValid = false;

    const syncPlacementGhost = () => {
      if (ghostModel) {
        ghostContainer.remove(ghostModel);
        ghostModel = null;
      }
      const item = propsRef.current.placingItem;
      if (!item) {
        ghostContainer.visible = false;
        return;
      }
      ghostModel = createShopItemModel(item.category);
      ghostModel.rotation.y = propsRef.current.placingRotation;
      ghostModel.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = ((obj as THREE.Mesh).material as THREE.MeshStandardMaterial).clone();
          m.transparent = true;
          m.opacity = 0.72;
          (obj as THREE.Mesh).material = m;
        }
      });
      ghostContainer.add(ghostModel);
      ghostRing.scale.setScalar(item.footprint * 0.65);
      if (ghostContainer.position.lengthSq() < 0.01) {
        ghostContainer.position.set(0, 0, -14);
      }
      ghostContainer.visible = true;
    };

    // --- True 4-Stage Construction Sequence (Foundation -> Walls -> Roof -> Details) ---
    const startConstruction = (missionId: number) => {
      const def = MISSION_DEFINITIONS.find((m) => m.id === missionId);
      if (!def) return;
      syncBuildings();
      const targetGroup = missionMeshes.get(missionId);
      if (!targetGroup) return;

      const [px, pz] = def.plotPosition;
      crane.position.set(px + def.plotSize[0] * 0.56, 0, pz - def.plotSize[1] * 0.36);
      crane.visible = true;

      camTransition = {
        pos: new THREE.Vector3(px + 14.5, 13.5, pz + 15.5),
        target: new THREE.Vector3(px, 1.3, pz),
      };

      if (!propsRef.current.animationsEnabled) {
        spawn3DStarBurst(px, pz);
        positionAmbientCrane();
        propsRef.current.onConstructionFinished();
        return;
      }

      const stages: THREE.Object3D[][] = [[], [], [], []];
      targetGroup.children.forEach((child) => {
        const s = typeof child.userData.buildStage === 'number' ? child.userData.buildStage : 1;
        stages[Math.min(3, Math.max(0, s))].push(child);
        child.visible = false;
      });

      constructionAnim = {
        missionId,
        targetGroup,
        stages,
        elapsed: 0,
        duration: 4.2,
        lastStageFired: -1,
        burstFired: false,
      };
    };

    const applyCameraCommand = (cmd: NonNullable<CityScene3DProps['cameraCommand']>) => {
      if (cmd.type === 'reset') {
        camTransition = { pos: defaultCamPos.clone(), target: defaultTarget.clone() };
      } else if (cmd.type === 'focus' && cmd.target) {
        const [tx, tz] = cmd.target;
        camTransition = {
          pos: new THREE.Vector3(tx + 15.5, 14.5, tz + 16.5),
          target: new THREE.Vector3(tx, 0.9, tz),
        };
      } else if (cmd.type === 'zoomIn') {
        const dir = camera.position.clone().sub(controls.target);
        dir.setLength(Math.max(14, dir.length() * 0.8));
        camTransition = { pos: controls.target.clone().add(dir), target: controls.target.clone() };
      } else if (cmd.type === 'zoomOut') {
        const dir = camera.position.clone().sub(controls.target);
        dir.setLength(Math.min(62, dir.length() * 1.25));
        camTransition = { pos: controls.target.clone().add(dir), target: controls.target.clone() };
      } else if (cmd.type === 'rotateLeft' || cmd.type === 'rotateRight') {
        const angle = cmd.type === 'rotateLeft' ? Math.PI / 4 : -Math.PI / 4;
        const offset = camera.position.clone().sub(controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
        camTransition = { pos: controls.target.clone().add(offset), target: controls.target.clone() };
      }
    };

    const applyGraphicsSettings = () => {
      const low = propsRef.current.lowGraphics || isSoftwareGl;
      renderer.setPixelRatio(low ? 1 : Math.min(window.devicePixelRatio, maxDpr));
      renderer.shadowMap.enabled = !low;
      clouds.forEach((c, idx) => {
        c.obj.visible = !propsRef.current.lowGraphics || idx < 2;
      });
      birds.forEach((b, idx) => {
        b.obj.visible = !propsRef.current.lowGraphics || idx < 1;
      });
    };

    sceneHandlesRef.current = {
      syncBuildings,
      syncPlacedItems,
      syncPlacementGhost,
      syncSelectionRing,
      startConstruction,
      applyCameraCommand,
      applyGraphicsSettings,
    };

    syncBuildings();
    syncPlacedItems();
    syncPlacementGhost();
    applyGraphicsSettings();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // --- Pointer Interaction ---
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastMoveCheck = 0;

    const updateMouseNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveCheck < 35) return;
      lastMoveCheck = now;

      updateMouseNDC(e.clientX, e.clientY);
      _raycaster.setFromCamera(_mouse, camera);

      const placing = propsRef.current.placingItem;
      if (placing && ghostContainer.visible) {
        if (_raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
          const snappedX = Math.round(_hitPoint.x * 2) / 2;
          const snappedZ = Math.round(_hitPoint.z * 2) / 2;
          ghostContainer.position.set(snappedX, 0, snappedZ);
          ghostValid = placing.isVehicle ? true : isValidPlacementSpot(snappedX, snappedZ, placing.footprint);
          (ghostRing.material as THREE.MeshBasicMaterial).color.setHex(ghostValid ? 0x10b981 : 0xef4444);
          renderer.domElement.style.cursor = ghostValid ? 'copy' : 'not-allowed';
        }
        return;
      }

      const hits = _raycaster.intersectObjects(clickableTargets, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 9) return;

      updateMouseNDC(e.clientX, e.clientY);
      _raycaster.setFromCamera(_mouse, camera);

      const placing = propsRef.current.placingItem;
      if (placing) {
        if (_raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
          const snappedX = Math.round(_hitPoint.x * 2) / 2;
          const snappedZ = Math.round(_hitPoint.z * 2) / 2;
          const valid = placing.isVehicle ? true : isValidPlacementSpot(snappedX, snappedZ, placing.footprint);
          if (valid) {
            propsRef.current.onPlaceShopItem(snappedX, snappedZ);
          }
        }
        return;
      }

      const hits = _raycaster.intersectObjects(clickableTargets, false);
      if (hits.length > 0) {
        const ud = hits[0].object.userData;
        if (ud.missionId) {
          propsRef.current.onSelectPlacedItem(null);
          propsRef.current.onSelectMissionPlot(ud.missionId as number);
          return;
        }
        if (ud.placedInstanceId) {
          const found = propsRef.current.placedItems.find((i) => i.instanceId === ud.placedInstanceId) ?? null;
          propsRef.current.onSelectPlacedItem(found);
          return;
        }
      } else {
        propsRef.current.onSelectPlacedItem(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // --- Main Animation Loop (paced with afterDraw on software WebGL) ---
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (gl.flush) gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateCarOnLoop(car: CarAgent, dt: number, elapsed: number) {
      car.t = (car.t + car.speed * car.direction * dt + 1) % 1;
      const p = car.t * 4;
      const o = car.laneOffset;
      let x = 0;
      let z = 0;
      let rotY = 0;
      if (p < 1) {
        x = THREE.MathUtils.lerp(-5, 5, p);
        z = -4.5 + o;
        rotY = car.direction === 1 ? 0 : Math.PI;
      } else if (p < 2) {
        x = 5 - o;
        z = THREE.MathUtils.lerp(-4.5, 5.5, p - 1);
        rotY = car.direction === 1 ? -Math.PI / 2 : Math.PI / 2;
      } else if (p < 3) {
        x = THREE.MathUtils.lerp(5, -5, p - 2);
        z = 5.5 - o;
        rotY = car.direction === 1 ? Math.PI : 0;
      } else {
        x = -5 + o;
        z = THREE.MathUtils.lerp(5.5, -4.5, p - 3);
        rotY = car.direction === 1 ? Math.PI / 2 : -Math.PI / 2;
      }
      car.mesh.position.set(x, 0.08, z);
      car.mesh.rotation.y = rotY;
      // Spin car wheels & subtle engine bounce
      const wheelSpin = dt * 9.5;
      for (const w of car.wheels) w.rotation.z -= wheelSpin;
      if (car.chassis) car.chassis.position.y = Math.sin(elapsed * 16 + car.t * 20) * 0.018;
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const animate = propsRef.current.animationsEnabled;

      if (camTransition) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camTransition.pos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camTransition.pos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camTransition.pos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camTransition.target.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camTransition.target.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camTransition.target.z, 5.5, dt);
        if (camera.position.distanceTo(camTransition.pos) < 0.08) {
          camTransition = null;
        }
      }

      controls.update();

      if (animate) {
        // 1. Ferris wheel spinning with level gondolas
        if (ferrisRotor) {
          ferrisRotor.rotation.z += dt * 0.36;
          for (const g of ferrisGondolas) g.rotation.z = -ferrisRotor.rotation.z;
        }

        // 2. River current ripples + gliding bobbing sailboat
        for (const w of riverWaves) {
          w.position.z += dt * 2.2;
          if (w.position.z > 32) w.position.z = -32;
        }
        sailboat.position.z += dt * 1.15;
        if (sailboat.position.z > 28) sailboat.position.z = -28;
        sailboat.rotation.z = Math.sin(elapsed * 2.2) * 0.06;

        // 3. Swaying perimeter & dynamic trees
        for (const item of swayPivots) {
          item.pivot.rotation.z = Math.sin(elapsed * 1.7 + item.offset) * 0.06;
          item.pivot.rotation.x = Math.cos(elapsed * 1.3 + item.offset) * 0.03;
        }
        for (const item of animRefs.dynamicSways) {
          item.pivot.rotation.z = Math.sin(elapsed * 1.8 + item.offset) * 0.055;
        }

        // 4. Drifting clouds & flapping circling birds
        for (const c of clouds) {
          c.obj.position.x += c.speed * dt;
          if (c.obj.position.x > 46) c.obj.position.x = -46;
          c.obj.position.y = c.baseY + Math.sin(elapsed * 0.6 + c.speed) * 0.25;
        }
        for (const b of birds) {
          if (!b.obj.visible) continue;
          const ang = elapsed * b.speed + b.phase;
          b.obj.position.set(Math.cos(ang) * b.radius, b.height + Math.sin(elapsed * 1.5 + b.phase) * 0.6, Math.sin(ang) * b.radius);
          b.obj.rotation.y = -ang;
          const flap = Math.sin(elapsed * 11 + b.phase) * 0.55;
          if (b.wingL) b.wingL.rotation.z = flap;
          if (b.wingR) b.wingR.rotation.z = -flap;
        }

        // 5. Bidirectional cars with spinning wheels
        for (const car of carAgents) {
          updateCarOnLoop(car, dt, elapsed);
        }

        // 6. Articulated walking citizens (swinging legs & arms!)
        for (const cit of citizens) {
          cit.pos += cit.dir * cit.speed * dt;
          if (cit.pos > cit.max) {
            cit.pos = cit.max;
            cit.dir = -1;
          } else if (cit.pos < cit.min) {
            cit.pos = cit.min;
            cit.dir = 1;
          }
          const stride = Math.sin(elapsed * 8.2 + cit.phase);
          const bob = Math.abs(stride) * 0.07;
          if (cit.legL) cit.legL.rotation.x = stride * 0.55;
          if (cit.legR) cit.legR.rotation.x = -stride * 0.55;
          if (cit.armL) cit.armL.rotation.x = -stride * 0.45;
          if (cit.armR) cit.armR.rotation.x = stride * 0.45;

          if (cit.axis === 'x') {
            cit.mesh.position.set(cit.pos, 0.04 + bob, cit.fixedCoord);
            cit.mesh.rotation.y = cit.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          } else {
            cit.mesh.position.set(cit.fixedCoord, 0.04 + bob, cit.pos);
            cit.mesh.rotation.y = cit.dir > 0 ? 0 : Math.PI;
          }
        }

        // 7. Flowing fountain water jets + ripples + floating badges + spinning crystals + athletes
        for (const f of animRefs.fountains) {
          const maxR = (f.userData.maxRadius as number) || 1.25;
          const maxH = (f.userData.maxHeight as number) || 1.45;
          f.children.forEach((child) => {
            if (child.name === 'fountainJet') {
              child.scale.y = 0.85 + Math.sin(elapsed * 10) * 0.16;
            } else if (child.userData.isDrop) {
              const t = (elapsed * 1.35 + (child.userData.phase as number)) % 1;
              const ang = (child.userData.angle as number) || 0;
              const radius = t * maxR;
              const height = Math.sin(t * Math.PI) * maxH - t * 0.95;
              child.position.set(Math.cos(ang) * radius, height, Math.sin(ang) * radius);
            }
          });
        }
        for (const rip of animRefs.ripples) {
          const rt = (elapsed * 0.75) % 1;
          rip.scale.setScalar(0.55 + rt * 1.45);
          ((rip as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = (1 - rt) * 0.6;
        }
        for (const badge of animRefs.badges) {
          badge.position.y = 1.72 + Math.sin(elapsed * 2.5) * 0.15;
          badge.rotation.y = elapsed * 0.85;
        }
        for (const cry of animRefs.crystals) {
          cry.rotation.y = elapsed * 1.2;
        }
        for (const a1 of animRefs.athletes1) {
          a1.position.y = 0.26 + Math.abs(Math.sin(elapsed * 5.2)) * 0.34;
        }
        for (const a2 of animRefs.athletes2) {
          a2.position.y = 0.26 + Math.abs(Math.cos(elapsed * 4.8)) * 0.34;
        }

        // 8. Working Tower Crane (either active 4-stage construction OR ambient job-site motion!)
        if (constructionAnim) {
          constructionAnim.elapsed += dt;
          const progress = Math.min(1, constructionAnim.elapsed / constructionAnim.duration);

          // Stage windows: [0..0.26], [0.26..0.56], [0.56..0.82], [0.82..1.0]
          const windows: [number, number][] = [
            [0.0, 0.26],
            [0.26, 0.56],
            [0.56, 0.82],
            [0.82, 1.0],
          ];

          windows.forEach(([start, end], stageIdx) => {
            if (progress >= start) {
              if (stageIdx > constructionAnim!.lastStageFired) {
                constructionAnim!.lastStageFired = stageIdx;
                if (stageIdx === 0 || stageIdx === 2) {
                  const pos = constructionAnim!.targetGroup.position;
                  spawnDustPuff(pos.x, pos.z);
                }
              }
              const localT = Math.min(1, (progress - start) / (end - start));
              const eased = easeOutBack(localT);
              for (const obj of constructionAnim!.stages[stageIdx]) {
                obj.visible = true;
                const baseY = (obj.userData.baseY as number) ?? 0;
                if (stageIdx === 2) {
                  // Roof lowers gently from crane into place!
                  obj.position.y = THREE.MathUtils.lerp(baseY + 2.8, baseY, Math.min(1, localT * 1.15));
                  obj.scale.setScalar(Math.min(1, 0.55 + localT * 0.45));
                } else {
                  obj.position.y = baseY;
                  obj.scale.set(
                    Math.max(0.05, Math.min(1.04, eased)),
                    Math.max(0.05, eased),
                    Math.max(0.05, Math.min(1.04, eased))
                  );
                }
              }
            }
          });

          // Active crane jib sweeps purposefully over plot while hoisting
          if (craneJib) craneJib.rotation.y = 2.4 + Math.sin(elapsed * 2.6) * 0.72;
          if (craneTrolley) craneTrolley.position.x = 2.6 + Math.cos(elapsed * 2.1) * 0.9;
          if (craneHook) craneHook.position.y = 0.2 + Math.sin(elapsed * 4.5) * 0.55;

          if (progress >= 0.86 && !constructionAnim.burstFired) {
            constructionAnim.burstFired = true;
            const pos = constructionAnim.targetGroup.position;
            spawn3DStarBurst(pos.x, pos.z);
          }

          if (progress >= 1) {
            // Normalize final transform cleanly
            constructionAnim.stages.flat().forEach((obj) => {
              obj.visible = true;
              obj.scale.set(1, 1, 1);
              if (typeof obj.userData.baseY === 'number') obj.position.y = obj.userData.baseY;
            });
            constructionAnim = null;
            positionAmbientCrane();
            propsRef.current.onConstructionFinished();
          }
        } else if (crane.visible) {
          // Ambient lively crane sweeping smoothly at the next construction plot!
          if (craneJib) craneJib.rotation.y = 2.35 + Math.sin(elapsed * 0.65) * 0.55;
          if (craneTrolley) craneTrolley.position.x = 2.7 + Math.sin(elapsed * 0.9) * 0.75;
          if (craneHook) craneHook.position.y = 0.25 + Math.sin(elapsed * 1.4) * 0.42;
        }

        // 9. Star burst & dust particle physics
        for (let i = starParticles.length - 1; i >= 0; i--) {
          const p = starParticles[i];
          p.life -= dt;
          p.vel.y -= 9.5 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.rotation.x += dt * 4;
          p.mesh.rotation.y += dt * 5;
          p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife));
          if (p.life <= 0) {
            starBurstGroup.remove(p.mesh);
            starParticles.splice(i, 1);
          }
        }

        // 10. Gentle selection ring pulse rotation
        if (selectionRing.visible) {
          selectionRing.rotation.z = elapsed * 1.4;
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    sceneHandlesRef.current.syncBuildings?.();
  }, [completedMissions]);

  useEffect(() => {
    sceneHandlesRef.current.syncPlacedItems?.();
  }, [placedItems]);

  useEffect(() => {
    sceneHandlesRef.current.syncPlacementGhost?.();
  }, [placingItem, placingRotation]);

  useEffect(() => {
    sceneHandlesRef.current.syncSelectionRing?.();
  }, [selectedPlacedId, placedItems]);

  useEffect(() => {
    if (buildingMissionId !== null) {
      sceneHandlesRef.current.startConstruction?.(buildingMissionId);
    }
  }, [buildingMissionId]);

  useEffect(() => {
    if (cameraCommand) {
      sceneHandlesRef.current.applyCameraCommand?.(cameraCommand);
    }
  }, [cameraCommand]);

  useEffect(() => {
    sceneHandlesRef.current.applyGraphicsSettings?.();
  }, [lowGraphics]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-sky-200">
      <div ref={mountRef} className="w-full h-full touch-none" />

      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-sky-100 p-6 text-center">
          <div className="max-w-md rounded-2xl bg-white p-6 shadow-md border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">3D qrafika rejimi yüklənmədi</h3>
            <p className="mt-2 text-sm text-slate-600">
              Cihazınızda WebGL müvəqqəti əlçatan deyil. Missiyaları, Həndəsə laboratoriyasını və ensiklopediyanı tam istifadə edə bilərsiniz.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
