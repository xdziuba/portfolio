"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { onReady } from "@/lib/intro";
import { useMediaQuery, useWebglSupport } from "@/lib/use-media-query";

// three.js stays out of the initial bundle; it loads once the intro is done.
const SceneCanvas = dynamic(() => import("./scene-canvas"), { ssr: false });

/**
 * Background layer. Live WebGL scene on capable desktops; the Cycles render of
 * the same Blender scene on phones, without WebGL, or with reduced motion.
 */
export function SceneRoot() {
  const webgl = useWebglSupport();
  const small = useMediaQuery("(max-width: 767px)");
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => onReady(() => setReady(true)), []);

  const live = webgl && !small && !reduce;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      {!live && (
        // eslint-disable-next-line @next/next/no-img-element -- decorative, already sized and compressed
        <img src="/renders/scene.webp" alt="" className="h-full w-full object-cover opacity-50" decoding="async" />
      )}
      {live && ready && (
        <div className={`h-full w-full transition-opacity duration-[1500ms] ${shown ? "opacity-100" : "opacity-0"}`}>
          <SceneCanvas onReady={() => setShown(true)} />
        </div>
      )}
      {/* Vignette keeps text contrast steady whatever the camera is looking at. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(10,10,11,0.85)_100%)]" />
    </div>
  );
}
