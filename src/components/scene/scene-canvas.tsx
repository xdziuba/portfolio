"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { COMMAND_EVENT } from "@/lib/intro";
import { createScreen, planarUv } from "./screen-texture";

gsap.registerPlugin(ScrollTrigger);

const MODEL = "/models/monolith.glb";

/** Camera stops, one per section in page order: [position, look-at]. */
const STOPS: [THREE.Vector3Tuple, THREE.Vector3Tuple][] = [
  [[-0.6, 0.2, 8.6], [-2.7, 0, 0]], // top: terminal in the right half, beside the hero panel
  [[-3.6, 1.4, 7.8], [0.6, 0, 0]], // projects
  [[3.8, -1.2, 8.2], [-0.4, 0, 0]], // repos
  [[0.4, 3.6, 7.4], [0, 0, 0]], // stack
  [[-2.8, -1.8, 7.2], [0, 0.2, 0]], // about
  [[0, 0.2, 10.5], [0, 0, 0]], // contact
];

// Scratch vectors: `sample` writes into caller-owned vectors and only reads these.
const nextPos = new THREE.Vector3();
const nextLook = new THREE.Vector3();
const wantLook = new THREE.Vector3();
const toCamera = new THREE.Vector3();

function sample(progress: number, pos: THREE.Vector3, look: THREE.Vector3) {
  const t = Math.min(STOPS.length - 1, Math.max(0, progress * (STOPS.length - 1)));
  const i = Math.min(STOPS.length - 2, Math.floor(t));
  const f = THREE.MathUtils.smootherstep(t - i, 0, 1);
  const [a, b] = [STOPS[i]!, STOPS[i + 1]!];
  pos.fromArray(a[0]).lerp(nextPos.fromArray(b[0]), f);
  look.fromArray(a[1]).lerp(nextLook.fromArray(b[1]), f);
}

type Key = {
  obj: THREE.Object3D;
  base: THREE.Vector3;
  rot: THREE.Euler;
  phase: number;
  legend: THREE.MeshPhysicalMaterial | null;
  glow: number;
};

/** Per-material finish: the GLB carries the PBR basics, these are what glTF can't say. */
function tune(mat: THREE.MeshPhysicalMaterial) {
  switch (mat.name) {
    case "Glass":
      // A thin pane needs reflections, not refraction: plain alpha keeps the screen text sharp
      // (the transmission buffer is lower resolution and mip-blurred).
      mat.transmission = 0;
      mat.transparent = true;
      mat.opacity = 0.08;
      mat.depthWrite = false;
      mat.envMapIntensity = 2.2;
      break;
    case "KeyGlass":
      mat.thickness = 0.35;
      mat.attenuationColor = new THREE.Color("#7cffc4");
      mat.attenuationDistance = 3;
      mat.roughness = 0;
      mat.envMapIntensity = 1.8;
      break;
    case "Aluminium":
      mat.envMapIntensity = 1.3;
      break;
    case "KeyDark":
      mat.roughness = 0.3;
      mat.envMapIntensity = 1.8;
      break;
    case "KeyLight":
      mat.envMapIntensity = 1.1;
      break;
  }
}

function Terminal() {
  const { scene } = useGLTF(MODEL);
  const group = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const scroll = useRef(0);
  const hovered = useRef<Key | null>(null);
  // Hover amount per cap, 0..1, eased every frame.
  const heat = useRef<number[]>([]);
  const look = useMemo(() => new THREE.Vector3(), []);
  const want = useMemo(() => new THREE.Vector3(), []);

  const screen = useMemo(() => {
    const family = getComputedStyle(document.body).getPropertyValue("--font-jetbrains-mono").trim() || "monospace";
    return createScreen(family);
  }, []);

  // Keycaps remember where Blender put them so they can drift around that spot.
  const keys = useMemo(() => {
    const found: Key[] = [];
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      const mat = mesh.material as THREE.MeshPhysicalMaterial | undefined;
      if (mat) tune(mat);
      if (obj.name === "Screen" && mesh.geometry) {
        planarUv(mesh.geometry);
        mesh.material = new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false });
      }
      if (/^Key_\d+$/.test(obj.name)) {
        // Each cap gets its own legend material so hover can light just that one.
        let legend: THREE.MeshPhysicalMaterial | null = null;
        obj.traverse((child) => {
          const m = child as THREE.Mesh;
          const lm = m.material as THREE.MeshPhysicalMaterial | undefined;
          if (lm?.name === "Legend") {
            legend = lm.clone();
            m.material = legend;
          }
        });
        found.push({ obj, base: obj.position.clone(), rot: obj.rotation.clone(), phase: found.length * 1.7, legend, glow: legend ? (legend as THREE.MeshPhysicalMaterial).emissiveIntensity : 0 });
      }
    });
    return found;
  }, [scene, screen]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / innerHeight) * 2 - 1;
    };
    const onCommand = (e: Event) => screen.push((e as CustomEvent<{ kind: "in" | "out"; text: string }[]>).detail);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener(COMMAND_EVENT, onCommand);
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        scroll.current = self.progress;
      },
    });
    scroll.current = st.progress;
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener(COMMAND_EVENT, onCommand);
      st.kill();
      screen.dispose();
    };
  }, [screen]);

  const keyOf = (e: ThreeEvent<PointerEvent>) => {
    let o: THREE.Object3D | null = e.object;
    while (o && !/^Key_\d+$/.test(o.name)) o = o.parent;
    return keys.find((k) => k.obj === o) ?? null;
  };

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    screen.update(t);

    // Tilt toward the pointer, damped so it feels heavy.
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointer.current.x * 0.3, 3, delta);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointer.current.y * 0.18, 3, delta);
    g.position.y = Math.sin(t * 0.6) * 0.05;

    const camera = state.camera;
    keys.forEach((k, i) => {
      // Hovered caps lift toward the viewer, turn a little and light up.
      const hot = (heat.current[i] = THREE.MathUtils.damp(heat.current[i] ?? 0, hovered.current === k ? 1 : 0, 7, delta));
      toCamera.copy(camera.position).sub(k.base).normalize().multiplyScalar(0.35 * hot);
      k.obj.position.set(
        k.base.x + Math.sin(t * 0.5 + k.phase) * 0.08 + toCamera.x,
        k.base.y + Math.sin(t * 0.7 + k.phase) * 0.12 + toCamera.y,
        k.base.z + Math.cos(t * 0.4 + k.phase) * 0.06 + toCamera.z,
      );
      k.obj.rotation.set(
        k.rot.x + Math.sin(t * 0.3 + k.phase) * 0.12 - hot * 0.25,
        k.rot.y + Math.sin(t * 0.2 + k.phase) * 0.2 + hot * 0.35,
        k.rot.z,
      );
      if (k.legend) k.legend.emissiveIntensity = k.glow * (1 + hot * 1.5);
    });

    // Full strength beside the hero; an ambient glow once panels sit on top of it.
    const hero = 1 - Math.min(1, scrollY / innerHeight);
    const opacity = (0.3 + 0.7 * hero).toFixed(2);
    if (state.gl.domElement.style.opacity !== opacity) state.gl.domElement.style.opacity = opacity;

    sample(scroll.current, want, wantLook);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, want.x, 2.5, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, want.y, 2.5, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, want.z, 2.5, delta);
    look.lerp(wantLook, 1 - Math.exp(-2.5 * delta));
    camera.lookAt(look);
  });

  return (
    <group ref={group}>
      <primitive
        object={scene}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          hovered.current = keyOf(e);
        }}
        onPointerOut={() => {
          hovered.current = null;
        }}
      />
    </group>
  );
}

export default function SceneCanvas({ onReady }: { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 35, position: STOPS[0]![0], near: 0.1, far: 50 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      // The page sits on top of the canvas, so listen on the body and raycast from there.
      eventSource={typeof document === "undefined" ? undefined : document.body}
      eventPrefix="client"
      onCreated={({ gl }) => {
        // Opaque page-coloured clear: with a transparent clear, three fills the transmission
        // buffer with half-white, which turns every glass surface milky. The grid sits above us.
        gl.setClearColor("#0a0a0b", 1);
        gl.toneMapping = THREE.AgXToneMapping;
        gl.toneMappingExposure = 1.1;
        onReady();
      }}
    >
      <Terminal />
      {/* A studio built from shapes, so no HDRI is fetched from a CDN. Thin strips draw the crisp edge highlights. */}
      <Environment resolution={512}>
        <Lightformer form="rect" intensity={2.4} position={[-4, 3, 5]} scale={[6, 4, 1]} />
        <Lightformer form="rect" intensity={3} position={[0, 4, 3]} rotation-x={Math.PI / 2.4} scale={[10, 0.25, 1]} />
        <Lightformer form="rect" intensity={2} position={[-5, 0, 2]} rotation-y={Math.PI / 2.2} scale={[0.25, 6, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#7cffc4" position={[5, 1, -3]} rotation-y={-Math.PI / 1.5} scale={[4, 4, 1]} />
        <Lightformer form="ring" intensity={1.2} position={[3, 3, 4]} scale={1.4} />
        <Lightformer form="rect" intensity={0.4} position={[0, -4, 3]} scale={[8, 1, 1]} />
      </Environment>
    </Canvas>
  );
}

useGLTF.preload(MODEL);
