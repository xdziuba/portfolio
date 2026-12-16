"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const MODEL = "/models/monolith.glb";

/** Camera stops, one per section in page order: [position, look-at]. */
const STOPS: [THREE.Vector3Tuple, THREE.Vector3Tuple][] = [
  [[-0.6, 0.2, 8.2], [-2.6, 0, 0]], // top: monolith in the right half, beside the hero panel
  [[-3.6, 1.4, 7.6], [0.6, 0, 0]], // projects
  [[3.8, -1.2, 8], [-0.4, 0, 0]], // repos
  [[0.4, 3.6, 7.2], [0, 0, 0]], // stack
  [[-2.8, -1.8, 7], [0, 0.2, 0]], // about
  [[0, 0.2, 10], [0, 0, 0]], // contact
];

// Scratch vectors: `sample` writes into caller-owned vectors and only reads these.
const nextPos = new THREE.Vector3();
const nextLook = new THREE.Vector3();
const wantLook = new THREE.Vector3();

function sample(progress: number, pos: THREE.Vector3, look: THREE.Vector3) {
  const t = Math.min(STOPS.length - 1, Math.max(0, progress * (STOPS.length - 1)));
  const i = Math.min(STOPS.length - 2, Math.floor(t));
  const f = THREE.MathUtils.smootherstep(t - i, 0, 1);
  const [a, b] = [STOPS[i]!, STOPS[i + 1]!];
  pos.fromArray(a[0]).lerp(nextPos.fromArray(b[0]), f);
  look.fromArray(a[1]).lerp(nextLook.fromArray(b[1]), f);
}

function Monolith() {
  const { scene } = useGLTF(MODEL);
  const group = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const scroll = useRef(0);
  const look = useMemo(() => new THREE.Vector3(), []);
  const want = useMemo(() => new THREE.Vector3(), []);

  // Keycaps remember where Blender put them so they can drift around that spot.
  const keys = useMemo(() => {
    const found: { obj: THREE.Object3D; base: THREE.Vector3; rot: THREE.Euler; phase: number }[] = [];
    scene.traverse((obj) => {
      if (/^Key_\d$/.test(obj.name)) {
        found.push({ obj, base: obj.position.clone(), rot: obj.rotation.clone(), phase: found.length * 1.7 });
      }
      const mesh = obj as THREE.Mesh;
      const mat = mesh.material as THREE.MeshPhysicalMaterial | undefined;
      if (mat?.transmission) {
        mat.thickness = mat.name === "Glass" ? 0.6 : 0.4;
        mat.envMapIntensity = 1.2;
      }
    });
    return found;
  }, [scene]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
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
      st.kill();
    };
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;

    // Tilt toward the pointer, damped so it feels heavy.
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointer.current.x * 0.35, 3, delta);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointer.current.y * 0.2, 3, delta);
    g.position.y = Math.sin(t * 0.6) * 0.06;

    for (const k of keys) {
      k.obj.position.set(
        k.base.x + Math.sin(t * 0.5 + k.phase) * 0.08,
        k.base.y + Math.sin(t * 0.7 + k.phase) * 0.12,
        k.base.z + Math.cos(t * 0.4 + k.phase) * 0.06,
      );
      k.obj.rotation.set(k.rot.x + Math.sin(t * 0.3 + k.phase) * 0.15, k.rot.y + t * 0.12, k.rot.z);
    }

    // Full strength beside the hero; an ambient glow once panels sit on top of it.
    const hero = 1 - Math.min(1, scrollY / innerHeight);
    const opacity = (0.3 + 0.7 * hero).toFixed(2);
    if (state.gl.domElement.style.opacity !== opacity) state.gl.domElement.style.opacity = opacity;

    const camera = state.camera;
    sample(scroll.current, want, wantLook);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, want.x, 2.5, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, want.y, 2.5, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, want.z, 2.5, delta);
    look.lerp(wantLook, 1 - Math.exp(-2.5 * delta));
    camera.lookAt(look);
  });

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  );
}

export default function SceneCanvas({ onReady }: { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 35, position: STOPS[0]![0], near: 0.1, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.AgXToneMapping;
        onReady();
      }}
    >
      <Monolith />
      {/* Studio light built from shapes, so no HDRI is fetched from a CDN. */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} position={[-4, 3, 4]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#7cffc4" position={[4, 1, -3]} scale={[4, 4, 1]} />
        <Lightformer form="ring" intensity={1.5} position={[0, 5, 2]} scale={2} />
        <Lightformer form="rect" intensity={0.5} position={[0, -4, 3]} scale={[8, 1, 1]} />
      </Environment>
    </Canvas>
  );
}

useGLTF.preload(MODEL);
