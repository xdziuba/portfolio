import * as THREE from "three";

type Row = { kind: "prompt" | "out"; text: string };

export const PROMPT = "~/dziuba $ ";
const W = 2048;
const H = 1200;
const FONT_PX = 74;
const LINE = FONT_PX * 1.7;
const LEFT = 116;
const TOP = 200;
const MAX_ROWS = 7;
const MAX_COLS = 40;

const BOOT: Row[] = [
  { kind: "prompt", text: PROMPT + "./portfolio --launch" },
  { kind: "out", text: "fetching github.com/xdziuba".padEnd(33, ".") + " ok" },
  { kind: "out", text: "loading scene ".padEnd(33, ".") + " ok" },
  { kind: "out", text: "mounting ~/projects ".padEnd(33, ".") + " ok" },
];

/**
 * The monitor's screen: a canvas the page writes to. It types the launch command,
 * then mirrors whatever is run in the page's command line. Redraws only when a
 * character, a row or the cursor blink changes.
 */
export function createScreen(fontFamily: string) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const shown: Row[] = [];
  const queue: { row: Row; typed: boolean }[] = BOOT.map((row, i) => ({ row, typed: i === 0 }));
  let current: { row: Row; chars: number } | null = null;
  let nextAt = 0.6;
  let lastKey = "";
  const font = `500 ${FONT_PX}px ${fontFamily}`;

  function draw(rows: Row[], cursor: boolean) {
    ctx.fillStyle = "#040606";
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.3, H * 0.2, 0, W * 0.3, H * 0.2, W * 0.8);
    glow.addColorStop(0, "rgba(124,255,196,0.07)");
    glow.addColorStop(1, "rgba(124,255,196,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.font = font;
    ctx.textBaseline = "alphabetic";
    let endX = LEFT;
    rows.forEach((row, i) => {
      const y = TOP + i * LINE;
      if (row.kind === "prompt") {
        ctx.fillStyle = "#7cffc4";
        ctx.fillText(PROMPT, LEFT, y);
        const rest = row.text.slice(PROMPT.length);
        ctx.fillStyle = "#e8e8ec";
        ctx.fillText(rest, LEFT + ctx.measureText(PROMPT).width, y);
        endX = LEFT + ctx.measureText(row.text).width;
      } else {
        const ok = row.text.endsWith(" ok");
        const body = ok ? row.text.slice(0, -2) : row.text;
        ctx.fillStyle = "#8e8e96";
        ctx.fillText(body, LEFT, y);
        if (ok) {
          ctx.fillStyle = "#7cffc4";
          ctx.fillText("ok", LEFT + ctx.measureText(body).width, y);
        }
        endX = LEFT + ctx.measureText(row.text).width;
      }
    });
    if (cursor) {
      const y = TOP + (rows.length - 1) * LINE;
      ctx.fillStyle = "#7cffc4";
      ctx.fillRect(endX + 6, y - FONT_PX * 0.82, FONT_PX * 0.56, FONT_PX * 1.02);
    }
    texture.needsUpdate = true;
  }

  return {
    texture,
    /** Mirror lines printed by the page's command line. */
    push(lines: { kind: "in" | "out"; text: string }[]) {
      for (const l of lines.slice(0, 4)) {
        const text = l.text.length > MAX_COLS ? l.text.slice(0, MAX_COLS - 1) + "…" : l.text;
        queue.push(l.kind === "in" ? { row: { kind: "prompt", text: PROMPT + text }, typed: true } : { row: { kind: "out", text }, typed: false });
      }
    },
    update(t: number) {
      if (!current && queue.length && t >= nextAt) {
        const next = queue.shift()!;
        current = { row: next.row, chars: next.typed ? PROMPT.length : next.row.text.length };
      }
      if (current && t >= nextAt) {
        if (current.chars < current.row.text.length) {
          current.chars += 1;
          nextAt = t + 0.035 + Math.random() * 0.05;
        } else {
          shown.push(current.row);
          if (shown.length > MAX_ROWS) shown.shift();
          current = null;
          nextAt = t + (queue[0]?.typed ? 0.5 : 0.16);
        }
      }

      const blink = Math.floor(t / 0.53) % 2 === 0;
      const rows = [...shown];
      if (current) rows.push({ ...current.row, text: current.row.text.slice(0, current.chars) });
      else rows.push({ kind: "prompt", text: PROMPT });
      while (rows.length > MAX_ROWS) rows.shift();
      const key = `${shown.length}|${queue.length}|${current?.chars ?? -1}|${blink}`;
      if (key === lastKey) return;
      lastKey = key;
      draw(rows, blink || current !== null);
    },
    dispose() {
      texture.dispose();
    },
  };
}

/** Planar UVs from the mesh's own bounds: the GLB ships without texture coordinates. */
export function planarUv(geometry: THREE.BufferGeometry) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const pos = geometry.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - box.min.x) / (box.max.x - box.min.x);
    uv[i * 2 + 1] = (pos.getY(i) - box.min.y) / (box.max.y - box.min.y);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}
