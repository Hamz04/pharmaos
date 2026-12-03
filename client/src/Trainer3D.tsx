// Trainer3D — the hands-on 3D pill-counting simulation.
//
// A stainless counting tray on a pharmacy counter, rendered with three.js.
// Tablets are real 3D meshes (one InstancedMesh). The trainee works the
// tray the way it is done on the job:
//   - press/drag on the loose side: the spatula follows the pointer and
//     sweeps tablets across the tray (simple 2D physics on the tray plane);
//   - tablets swept past the divider snap into the counting zone, arranged
//     in groups of 5 (quincunx clusters on a grid);
//   - press/drag a counted tablet to pick it back up and return it to the
//     loose side;
//   - pour(): counted tablets arc one by one through the tray spout into
//     the amber vial, whose fill level rises.
//
// The component owns only the simulation. Round state (prescription,
// timer, streaks, result, server logging) stays in Trainer.tsx; this
// component reports the counted total through onCountChange and signals
// the end of the pour through onPourDone.

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import type { Lang } from "./content";
import { STRINGS } from "./strings";

export interface Trainer3DHandle {
  /** Play the pour animation for the currently counted tablets. */
  pour: () => void;
}

interface Trainer3DProps {
  /** Total tablets poured onto the tray (target + overpour). */
  pool: number;
  /** Medication name, printed on the vial label. */
  medName: string;
  lang: Lang;
  /** When true, pointer input is ignored (pour running / result shown). */
  locked: boolean;
  onCountChange: (counted: number) => void;
  onFirstInteract: () => void;
  onPourDone: () => void;
}

// ---------------------------------------------------------------------------
// Tray geometry (world units ≈ decimetres; tray top surface at y = TRAY_Y)
// ---------------------------------------------------------------------------
const TRAY_Y = 0.3;
const INNER = { xMin: -7.2, xMax: 5.2, zMin: -3.6, zMax: 3.2 };
/** Divider between the loose side and the counting zone. */
const DIVIDER_X = 0.0;
/** A loose tablet whose centre crosses this x is captured into a group. */
const CAPTURE_X = 0.35;
/** Release x above which a held tablet is counted, below it is loose. */
const HOLD_COUNT_X = 0.15;

const PILL_R = 0.145;

// Counting-zone slot grid: groups of 5 in quincunx clusters.
const SLOT_COLS = 7;
const SLOT_ROWS = 9;
const ZONE = { x0: 0.4, zTop: 3.2, w: 4.8, d: 6.8 };
const QUINCUNX: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [-0.2, -0.2],
  [0.2, -0.2],
  [-0.2, 0.2],
  [0.2, 0.2],
];

function slotPosition(slot: number): { x: number; z: number } {
  const group = Math.floor(slot / 5);
  const within = slot % 5;
  const col = group % SLOT_COLS;
  const row = Math.floor(group / SLOT_COLS);
  const cellW = ZONE.w / SLOT_COLS;
  const cellD = ZONE.d / SLOT_ROWS;
  const cx = ZONE.x0 + (col + 0.5) * cellW;
  const cz = ZONE.zTop - (row + 0.5) * cellD;
  const off = QUINCUNX[within] ?? [0, 0];
  return { x: cx + off[0], z: cz + off[1] };
}

// Spout (gap in the front rim) and vial mouth, world coordinates.
const SPOUT = new THREE.Vector3(4.8, 1.15, 3.95);
const VIAL_POS = { x: 7.35, z: 2.3 };
const VIAL_MOUTH = new THREE.Vector3(VIAL_POS.x, 2.5, VIAL_POS.z);
const VIAL_CAPACITY = 140; // tablets that fill the vial visually

const LOOSE_COLOR = new THREE.Color(0xf7f4ec);
const COUNTED_COLOR = new THREE.Color(0xa3d635);

type PillState = "loose" | "held" | "toSlot" | "counted" | "pouring" | "gone";

interface Pill {
  x: number;
  z: number;
  vx: number;
  vz: number;
  state: PillState;
  /** Position in the counted order; -1 when not counted. */
  slot: number;
  /** Pour animation clock (seconds since this pill started flying). */
  pourT: number;
  pourDelay: number;
  fromX: number;
  fromZ: number;
}

/** Small procedural room used only as a PMREM environment for reflections. */
function makeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9aa48e);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const add = (
    color: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ) => {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }),
    );
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    scene.add(m);
  };
  add(0xffffff, 0, 8, 0, 30, 0.1, 30); // bright ceiling light panel
  add(0xdfe8cf, 0, 0, -14, 30, 16, 0.1); // back wall
  add(0x8b9a76, -14, 0, 0, 0.1, 16, 30); // side wall
  add(0xf3f6ea, 14, 0, 0, 0.1, 16, 30);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(scene, 0.04).texture;
  pmrem.dispose();
  return tex;
}

/** Canvas texture: faint group-of-5 grid for the counting-zone floor. */
function makeZoneTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 724;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#e9f3d3";
    g.fillRect(0, 0, c.width, c.height);
    const cw = c.width / SLOT_COLS;
    const ch = c.height / SLOT_ROWS;
    g.strokeStyle = "rgba(77, 124, 15, 0.35)";
    g.lineWidth = 2;
    for (let i = 0; i <= SLOT_COLS; i++) {
      g.beginPath();
      g.moveTo(i * cw, 0);
      g.lineTo(i * cw, c.height);
      g.stroke();
    }
    for (let i = 0; i <= SLOT_ROWS; i++) {
      g.beginPath();
      g.moveTo(0, i * ch);
      g.lineTo(c.width, i * ch);
      g.stroke();
    }
    g.fillStyle = "rgba(77, 124, 15, 0.4)";
    g.font = "bold 26px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let col = 0; col < SLOT_COLS; col++) {
      for (let row = 0; row < SLOT_ROWS; row++) {
        g.fillText("5", (col + 0.5) * cw, (row + 0.5) * ch);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Canvas texture: the vial's paper label with the medication name. */
function makeLabelTexture(medName: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 300;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#fdfcf7";
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = "#4d7c0f";
    g.lineWidth = 6;
    g.strokeRect(14, 14, c.width - 28, c.height - 28);
    g.fillStyle = "#3f6212";
    g.font = "bold 34px sans-serif";
    g.textAlign = "center";
    g.fillText("PharmaOS", c.width / 2, 64);
    g.fillStyle = "#1e2b10";
    // Shrink the medication name until it fits on one line.
    let size = 44;
    g.font = `bold ${size}px sans-serif`;
    while (g.measureText(medName).width > c.width - 60 && size > 20) {
      size -= 4;
      g.font = `bold ${size}px sans-serif`;
    }
    g.fillText(medName, c.width / 2, 150);
    g.fillStyle = "#5d6f47";
    g.font = "28px sans-serif";
    g.fillText("Formation ATP — simulation", c.width / 2, 220);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Rounded-edge tablet profile, lathed into a 3D tablet mesh geometry. */
function makeTabletGeometry(): THREE.LatheGeometry {
  const pts: Array<[number, number]> = [
    [0, 0],
    [0.1, 0],
    [0.135, 0.012],
    [PILL_R, 0.035],
    [0.135, 0.058],
    [0.1, 0.07],
    [0, 0.07],
  ];
  return new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    20,
  );
}

export const Trainer3D = forwardRef<Trainer3DHandle, Trainer3DProps>(
  function Trainer3D(props, ref) {
    const hostRef = useRef<HTMLDivElement>(null);
    const [failed, setFailed] = useState(false);

    // Latest props for the render loop (avoids re-creating the scene).
    const propsRef = useRef(props);
    propsRef.current = props;
    const pourRef = useRef<() => void>(() => {});

    useImperativeHandle(ref, () => ({
      pour: () => pourRef.current(),
    }));

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true });
      } catch {
        setFailed(true);
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      host.appendChild(renderer.domElement);
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.touchAction = "none";

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xe6edd8);
      scene.environment = makeEnvironment(renderer);

      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
      const camTarget = new THREE.Vector3(1.0, 0, 0.2);
      const camDir = new THREE.Vector3(0, 0.74, 0.67).normalize();

      // -- Lights: key + fill + rim --------------------------------------
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a76, 0.55));
      const key = new THREE.DirectionalLight(0xfff6e0, 2.6);
      key.position.set(6, 14, 7);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.left = -11;
      key.shadow.camera.right = 11;
      key.shadow.camera.top = 11;
      key.shadow.camera.bottom = -11;
      key.shadow.camera.far = 40;
      key.shadow.bias = -0.0004;
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xd8ecc0, 0.7);
      rim.position.set(-8, 6, -9);
      scene.add(rim);

      // -- Counter top ----------------------------------------------------
      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(30, 0.6, 20),
        new THREE.MeshStandardMaterial({ color: 0x8a9a72, roughness: 0.95 }),
      );
      counter.position.set(0, -0.31, 0);
      counter.receiveShadow = true;
      scene.add(counter);

      // -- Counting tray ---------------------------------------------------
      const steel = new THREE.MeshStandardMaterial({
        color: 0xc2cad2,
        metalness: 0.85,
        roughness: 0.38,
      });
      const tray = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(13, 0.3, 7.4), steel);
      base.position.set(-1, 0.15, -0.2);
      base.castShadow = true;
      base.receiveShadow = true;
      tray.add(base);

      const wallGeoX = new THREE.BoxGeometry(13, 0.55, 0.18);
      const wallGeoZ = new THREE.BoxGeometry(0.18, 0.55, 7.4);
      const mkWall = (geo: THREE.BoxGeometry, x: number, z: number) => {
        const w = new THREE.Mesh(geo, steel);
        w.position.set(x, TRAY_Y + 0.27, z);
        w.castShadow = true;
        w.receiveShadow = true;
        tray.add(w);
      };
      mkWall(wallGeoX, -1, -3.81); // back rim
      mkWall(wallGeoZ, -7.41, -0.2); // left rim
      mkWall(wallGeoZ, 5.41, -0.2); // right rim
      // Front rim in two segments: the gap between them is the pour spout.
      const frontA = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.55, 0.18), steel);
      frontA.position.set(-1.65, TRAY_Y + 0.27, 3.41);
      frontA.castShadow = true;
      frontA.receiveShadow = true;
      tray.add(frontA);
      const chute = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 1.0), steel);
      chute.position.set(4.8, 0.26, 3.85);
      chute.rotation.x = -0.32;
      chute.castShadow = true;
      tray.add(chute);
      // Divider between loose side and counting zone.
      const divider = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.16, 6.8),
        new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.5 }),
      );
      divider.position.set(DIVIDER_X, TRAY_Y + 0.08, -0.2);
      divider.castShadow = true;
      tray.add(divider);
      // Counting-zone floor with the group-of-5 grid.
      const zone = new THREE.Mesh(
        new THREE.PlaneGeometry(ZONE.w, ZONE.d),
        new THREE.MeshStandardMaterial({
          map: makeZoneTexture(),
          roughness: 0.6,
        }),
      );
      zone.rotation.x = -Math.PI / 2;
      zone.position.set(ZONE.x0 + ZONE.w / 2, TRAY_Y + 0.006, -0.2);
      zone.receiveShadow = true;
      tray.add(zone);
      scene.add(tray);

      // -- Vial ------------------------------------------------------------
      const vial = new THREE.Group();
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 2.3, 36, 1, true),
        new THREE.MeshPhysicalMaterial({
          color: 0xd97706,
          roughness: 0.12,
          metalness: 0,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      glass.position.y = 1.15;
      glass.renderOrder = 3;
      vial.add(glass);
      // Mouth ring so the vial opening reads clearly from the counter angle.
      const mouth = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.07, 12, 36),
        new THREE.MeshPhysicalMaterial({
          color: 0xb45309,
          roughness: 0.25,
          transparent: true,
          opacity: 0.85,
        }),
      );
      mouth.rotation.x = Math.PI / 2;
      mouth.position.y = 2.3;
      vial.add(mouth);
      const vialBottom = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.8, 0.12, 36),
        new THREE.MeshPhysicalMaterial({
          color: 0xb45309,
          roughness: 0.2,
          transparent: true,
          opacity: 0.7,
        }),
      );
      vialBottom.position.y = 0.06;
      vial.add(vialBottom);
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.74, 0.74, 1, 24),
        new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.55 }),
      );
      fill.scale.y = 0.001;
      fill.position.y = 0.12;
      vial.add(fill);
      // Label wrapped around the vial's curve (a flat plane would float
      // off the surface at this camera angle).
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(0.87, 0.87, 0.9, 24, 1, true, -0.85, 1.7),
        new THREE.MeshStandardMaterial({
          map: makeLabelTexture(propsRef.current.medName),
          roughness: 0.8,
        }),
      );
      label.position.y = 1.25;
      vial.add(label);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.35, 28),
        new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: 0.4 }),
      );
      cap.position.set(-1.55, 0.18, 0.75);
      cap.castShadow = true;
      vial.add(cap);
      vial.position.set(VIAL_POS.x, 0, VIAL_POS.z);
      scene.add(vial);

      // -- Spatula -----------------------------------------------------------
      const spatula = new THREE.Group();
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.05, 1.05),
        new THREE.MeshStandardMaterial({
          color: 0xe8ecf0,
          metalness: 0.9,
          roughness: 0.25,
        }),
      );
      blade.castShadow = true;
      spatula.add(blade);
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 1.5, 14),
        new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.4 }),
      );
      handle.rotation.z = Math.PI / 2;
      handle.position.set(-1.55, 0.05, 0);
      handle.castShadow = true;
      spatula.add(handle);
      const SPATULA_REST = { x: -5.4, z: 2.3 };
      spatula.position.set(SPATULA_REST.x, TRAY_Y + 0.06, SPATULA_REST.z);
      spatula.rotation.y = -0.45;
      scene.add(spatula);

      // -- Tablets -----------------------------------------------------------
      const pool = propsRef.current.pool;
      const pills: Pill[] = [];
      for (let i = 0; i < pool; i++) {
        pills.push({
          x: INNER.xMin + 0.4 + Math.random() * 6.1,
          z: INNER.zMin + 0.3 + Math.random() * (INNER.zMax - INNER.zMin - 0.6),
          vx: 0,
          vz: 0,
          state: "loose",
          slot: -1,
          pourT: 0,
          pourDelay: 0,
          fromX: 0,
          fromZ: 0,
        });
      }
      // Relax the initial scatter so tablets do not overlap.
      for (let iter = 0; iter < 36; iter++) {
        for (let i = 0; i < pills.length; i++) {
          const a = pills[i];
          if (!a) continue;
          for (let j = i + 1; j < pills.length; j++) {
            const b = pills[j];
            if (!b) continue;
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const d2 = dx * dx + dz * dz;
            const min = PILL_R * 2.1;
            if (d2 > 0.0001 && d2 < min * min) {
              const d = Math.sqrt(d2);
              const push = ((min - d) / d) * 0.5;
              a.x -= dx * push;
              a.z -= dz * push;
              b.x += dx * push;
              b.z += dz * push;
            }
          }
          a.x = THREE.MathUtils.clamp(a.x, INNER.xMin + PILL_R, DIVIDER_X - 0.55);
          a.z = THREE.MathUtils.clamp(a.z, INNER.zMin + PILL_R, INNER.zMax - PILL_R);
        }
      }

      const pillMesh = new THREE.InstancedMesh(
        makeTabletGeometry(),
        new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 }),
        pool,
      );
      pillMesh.castShadow = true;
      pillMesh.receiveShadow = true;
      pillMesh.frustumCulled = false;
      pillMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < pool; i++) pillMesh.setColorAt(i, LOOSE_COLOR);
      scene.add(pillMesh);

      // -- Simulation state --------------------------------------------------
      let counted = 0;
      let poured = 0;
      let pouring = false;
      let pourDoneFired = false;
      let interacted = false;
      const setCounted = (n: number) => {
        if (n !== counted) {
          counted = n;
          propsRef.current.onCountChange(n);
        }
      };
      /** Ordered list of counted pills; index in the list is the slot. */
      const countedList: Pill[] = [];
      const assignSlot = (p: Pill) => {
        p.slot = countedList.length;
        countedList.push(p);
        setCounted(countedList.length);
      };
      const releaseSlot = (p: Pill) => {
        const idx = countedList.indexOf(p);
        if (idx >= 0) countedList.splice(idx, 1);
        p.slot = -1;
        countedList.forEach((q, i) => {
          q.slot = i;
        });
        setCounted(countedList.length);
      };

      pourRef.current = () => {
        if (pouring || countedList.length === 0) return;
        pouring = true;
        pourDoneFired = false;
        const n = countedList.length;
        const stagger = Math.min(14, 3000 / Math.max(1, n)) / 1000;
        countedList.forEach((p, i) => {
          p.state = "pouring";
          p.pourT = 0;
          p.pourDelay = i * stagger;
          p.fromX = p.x;
          p.fromZ = p.z;
        });
      };

      // -- Pointer interaction ----------------------------------------------
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      const trayPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TRAY_Y);
      const hitPoint = new THREE.Vector3();
      let mode: "none" | "sweep" | "grab" = "none";
      let held: Pill | null = null;
      const pointer = { x: 0, z: 0, active: false };
      const spatulaTarget = { ...SPATULA_REST };
      let spatulaActive = false;

      const toTrayPoint = (ev: PointerEvent): boolean => {
        const rect = renderer.domElement.getBoundingClientRect();
        ndc.set(
          ((ev.clientX - rect.left) / rect.width) * 2 - 1,
          -((ev.clientY - rect.top) / rect.height) * 2 + 1,
        );
        raycaster.setFromCamera(ndc, camera);
        return raycaster.ray.intersectPlane(trayPlane, hitPoint) !== null;
      };

      const onDown = (ev: PointerEvent) => {
        if (propsRef.current.locked) return;
        if (!toTrayPoint(ev)) return;
        if (!interacted) {
          interacted = true;
          propsRef.current.onFirstInteract();
        }
        renderer.domElement.setPointerCapture(ev.pointerId);
        pointer.x = hitPoint.x;
        pointer.z = hitPoint.z;
        pointer.active = true;
        if (hitPoint.x > HOLD_COUNT_X) {
          // Counting side: pick a counted tablet back up.
          let best: Pill | null = null;
          let bestD = 0.65;
          for (const p of pills) {
            if (p.state !== "counted" && p.state !== "toSlot") continue;
            const d = Math.hypot(p.x - hitPoint.x, p.z - hitPoint.z);
            if (d < bestD) {
              bestD = d;
              best = p;
            }
          }
          if (best) {
            releaseSlot(best);
            best.state = "held";
            best.vx = 0;
            best.vz = 0;
            held = best;
            mode = "grab";
            pillMesh.setColorAt(pills.indexOf(best), LOOSE_COLOR);
            if (pillMesh.instanceColor) pillMesh.instanceColor.needsUpdate = true;
          } else {
            mode = "none";
          }
        } else {
          mode = "sweep";
          spatulaActive = true;
          spatulaTarget.x = THREE.MathUtils.clamp(hitPoint.x, INNER.xMin + 0.5, 0.3);
          spatulaTarget.z = THREE.MathUtils.clamp(
            hitPoint.z,
            INNER.zMin + 0.5,
            INNER.zMax - 0.5,
          );
        }
      };
      const onMove = (ev: PointerEvent) => {
        if (!pointer.active || propsRef.current.locked) return;
        if (!toTrayPoint(ev)) return;
        pointer.x = hitPoint.x;
        pointer.z = hitPoint.z;
        if (mode === "sweep") {
          spatulaTarget.x = THREE.MathUtils.clamp(hitPoint.x, INNER.xMin + 0.5, 0.3);
          spatulaTarget.z = THREE.MathUtils.clamp(
            hitPoint.z,
            INNER.zMin + 0.5,
            INNER.zMax - 0.5,
          );
        }
      };
      const onUp = () => {
        if (held) {
          if (held.x > HOLD_COUNT_X) {
            held.state = "toSlot";
            assignSlot(held);
            pillMesh.setColorAt(pills.indexOf(held), COUNTED_COLOR);
            if (pillMesh.instanceColor) pillMesh.instanceColor.needsUpdate = true;
          } else {
            held.state = "loose";
          }
          held = null;
        }
        mode = "none";
        pointer.active = false;
        spatulaActive = false;
      };
      renderer.domElement.addEventListener("pointerdown", onDown);
      renderer.domElement.addEventListener("pointermove", onMove);
      renderer.domElement.addEventListener("pointerup", onUp);
      renderer.domElement.addEventListener("pointercancel", onUp);

      // -- Resize -------------------------------------------------------------
      const fitCamera = () => {
        const w = host.clientWidth || 1;
        const h = host.clientHeight || 1;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        const halfW = 8.7;
        const halfH = 5.3;
        const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const dist = Math.max(halfW / (tanV * camera.aspect), halfH / tanV) * 1.06;
        camera.position.copy(camTarget).addScaledVector(camDir, dist);
        camera.lookAt(camTarget);
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(fitCamera);
      ro.observe(host);
      fitCamera();

      // -- Frame loop -----------------------------------------------------------
      const dummy = new THREE.Object3D();
      let raf = 0;
      let last = performance.now();

      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        try {
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          const lockedNow = propsRef.current.locked && !pouring;

          // Spatula follows its target (pointer while sweeping, rest spot
          // otherwise) and pushes loose tablets out of its disc.
          const sTarget = spatulaActive && !lockedNow ? spatulaTarget : SPATULA_REST;
          const prevSx = spatula.position.x;
          const prevSz = spatula.position.z;
          spatula.position.x += (sTarget.x - spatula.position.x) * 0.45;
          spatula.position.z += (sTarget.z - spatula.position.z) * 0.45;
          spatula.position.y = TRAY_Y + 0.06;
          const svx = dt > 0 ? (spatula.position.x - prevSx) / dt : 0;
          const svz = dt > 0 ? (spatula.position.z - prevSz) / dt : 0;
          if (spatulaActive) {
            spatula.rotation.y = THREE.MathUtils.clamp(-svx * 0.02, -0.5, 0.5);
            spatula.rotation.z = THREE.MathUtils.clamp(svx * 0.012, -0.2, 0.2);
          } else {
            spatula.rotation.y += (-0.45 - spatula.rotation.y) * 0.08;
            spatula.rotation.z += (0 - spatula.rotation.z) * 0.08;
          }

          if (!lockedNow) {
            // Spatula sweep: displace loose tablets around the blade disc.
            if (spatulaActive) {
              const R = 0.95;
              for (const p of pills) {
                if (p.state !== "loose") continue;
                const dx = p.x - spatula.position.x;
                const dz = p.z - spatula.position.z;
                const d2 = dx * dx + dz * dz;
                const rr = R + PILL_R;
                if (d2 < rr * rr && d2 > 0.0001) {
                  const d = Math.sqrt(d2);
                  const nx = dx / d;
                  const nz = dz / d;
                  p.x = spatula.position.x + nx * rr;
                  p.z = spatula.position.z + nz * rr;
                  p.vx = svx * 0.9 + nx * 1.2;
                  p.vz = svz * 0.9 + nz * 1.2;
                }
              }
            }
            // Loose-tablet physics: integrate, collide, keep on the tray.
            const sub = 2;
            const sdt = dt / sub;
            for (let s = 0; s < sub; s++) {
              for (const p of pills) {
                if (p.state !== "loose") continue;
                p.x += p.vx * sdt;
                p.z += p.vz * sdt;
                p.vx *= 0.88;
                p.vz *= 0.88;
                if (p.x < INNER.xMin + PILL_R) {
                  p.x = INNER.xMin + PILL_R;
                  p.vx = Math.abs(p.vx) * 0.3;
                }
                if (p.x > INNER.xMax - PILL_R) {
                  p.x = INNER.xMax - PILL_R;
                  p.vx = -Math.abs(p.vx) * 0.3;
                }
                if (p.z < INNER.zMin + PILL_R) {
                  p.z = INNER.zMin + PILL_R;
                  p.vz = Math.abs(p.vz) * 0.3;
                }
                if (p.z > INNER.zMax - PILL_R) {
                  p.z = INNER.zMax - PILL_R;
                  p.vz = -Math.abs(p.vz) * 0.3;
                }
              }
              for (let i = 0; i < pills.length; i++) {
                const a = pills[i];
                if (!a || a.state !== "loose") continue;
                for (let j = i + 1; j < pills.length; j++) {
                  const b = pills[j];
                  if (!b || b.state !== "loose") continue;
                  const dx = b.x - a.x;
                  const dz = b.z - a.z;
                  const d2 = dx * dx + dz * dz;
                  const min = PILL_R * 2.05;
                  if (d2 > 0.0001 && d2 < min * min) {
                    const d = Math.sqrt(d2);
                    const push = ((min - d) / d) * 0.5;
                    a.x -= dx * push;
                    a.z -= dz * push;
                    b.x += dx * push;
                    b.z += dz * push;
                  }
                }
              }
            }
            // Capture: a loose tablet across the divider joins the count.
            for (const p of pills) {
              if (p.state === "loose" && p.x > CAPTURE_X) {
                p.state = "toSlot";
                p.vx = 0;
                p.vz = 0;
                assignSlot(p);
                pillMesh.setColorAt(pills.indexOf(p), COUNTED_COLOR);
                if (pillMesh.instanceColor) pillMesh.instanceColor.needsUpdate = true;
              }
            }
            // Held tablet follows the pointer.
            if (held && mode === "grab") {
              held.x += (THREE.MathUtils.clamp(pointer.x, INNER.xMin + PILL_R, INNER.xMax - PILL_R) - held.x) * 0.5;
              held.z += (THREE.MathUtils.clamp(pointer.z, INNER.zMin + PILL_R, INNER.zMax - PILL_R) - held.z) * 0.5;
            }
          }

          // Pour animation + counted-slot easing + instance matrices.
          let pourAlive = false;
          for (let i = 0; i < pills.length; i++) {
            const p = pills[i];
            if (!p) continue;
            let y = TRAY_Y;
            let scale = 1;
            if (p.state === "toSlot" || p.state === "counted") {
              const s = slotPosition(p.slot);
              p.x += (s.x - p.x) * 0.22;
              p.z += (s.z - p.z) * 0.22;
              if (p.state === "toSlot" && Math.hypot(s.x - p.x, s.z - p.z) < 0.02) {
                p.state = "counted";
              }
            } else if (p.state === "held") {
              y = TRAY_Y + 0.28;
            } else if (p.state === "pouring") {
              pourAlive = true;
              p.pourT += dt;
              const t = THREE.MathUtils.clamp((p.pourT - p.pourDelay) / 0.55, 0, 1);
              if (t > 0) {
                const a = new THREE.Vector3(p.fromX, TRAY_Y + 0.1, p.fromZ);
                const pos = new THREE.Vector3();
                // Quadratic bezier legs: slot -> spout -> vial mouth.
                if (t < 0.55) {
                  const u = t / 0.55;
                  const ctrl = a.clone().lerp(SPOUT, 0.5).setY(1.5);
                  pos
                    .copy(a)
                    .multiplyScalar((1 - u) * (1 - u))
                    .addScaledVector(ctrl, 2 * (1 - u) * u)
                    .addScaledVector(SPOUT, u * u);
                } else {
                  const u = (t - 0.55) / 0.45;
                  const ctrl = SPOUT.clone().lerp(VIAL_MOUTH, 0.5).setY(3.1);
                  pos
                    .copy(SPOUT)
                    .multiplyScalar((1 - u) * (1 - u))
                    .addScaledVector(ctrl, 2 * (1 - u) * u)
                    .addScaledVector(VIAL_MOUTH, u * u);
                }
                p.x = pos.x;
                p.z = pos.z;
                y = pos.y;
                if (t >= 1) {
                  p.state = "gone";
                  poured += 1;
                  const frac = Math.min(1, poured / VIAL_CAPACITY);
                  fill.scale.y = Math.max(0.02, frac * 1.7);
                  fill.position.y = 0.12 + fill.scale.y / 2;
                }
              } else {
                const s = slotPosition(p.slot);
                p.x = s.x;
                p.z = s.z;
              }
            } else if (p.state === "gone") {
              scale = 0;
            }
            dummy.position.set(p.x, y, p.z);
            dummy.scale.setScalar(scale);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            pillMesh.setMatrixAt(i, dummy.matrix);
          }
          pillMesh.instanceMatrix.needsUpdate = true;

          if (pouring && !pourAlive && !pourDoneFired) {
            pourDoneFired = true;
            pouring = false;
            propsRef.current.onPourDone();
          }

          renderer.render(scene, camera);
        } catch {
          // Keep the loop alive on transient errors; a hard failure shows
          // up as a frozen canvas rather than a crashed page.
          last = now;
        }
      };
      raf = requestAnimationFrame(tick);

      return () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        renderer.domElement.removeEventListener("pointerdown", onDown);
        renderer.domElement.removeEventListener("pointermove", onMove);
        renderer.domElement.removeEventListener("pointerup", onUp);
        renderer.domElement.removeEventListener("pointercancel", onUp);
        renderer.dispose();
        host.removeChild(renderer.domElement);
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            const mat = obj.material;
            if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
            else mat.dispose();
          }
        });
      };
      // Scene is built once per mount; Trainer remounts per round via key.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (failed) {
      return (
        <div className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--surface-alt)] p-6 text-center">
          <p className="text-sm text-[var(--dim)]">{STRINGS[props.lang].webglError}</p>
        </div>
      );
    }

    return (
      <div
        ref={hostRef}
        className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#e6edd8] sm:aspect-[16/10]"
        role="application"
        aria-label={STRINGS[props.lang].trainerTitle}
      />
    );
  },
);
