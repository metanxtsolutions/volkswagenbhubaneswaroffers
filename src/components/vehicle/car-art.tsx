import { useId } from "react";
import type { Vehicle } from "@/db/schema";

/**
 * Vector "studio render" used when the dealership has not uploaded official photography yet.
 * It draws a side profile for the body style in the model's accent colour. It is a deliberate
 * placeholder, not a depiction of the real vehicle.
 */

type Shape = {
  x0: number; x1: number; wf: number; wr: number; r: number; bottom: number;
  nose: number; hood: number; a: number; b: number; c: number; roof: number; rearRoof: number;
  d: number; tail: number; belt: number; style: "hatch" | "sedan" | "suv" | "coupe"; rails?: boolean;
};

/** Approximate real-world proportions in millimetres, converted to SVG units below. */
type Proportions = {
  L: number; H: number; WB: number; fo: number; r: number; gc: number; noseH: number; hoodH: number; beltH: number;
  aF: number; bF: number; cF: number; dF: number; tailH: number; roofDrop: number; style: Shape["style"]; rails?: boolean;
};

const GROUND = 240;
const K = 0.115;

const PROPORTIONS: Record<Vehicle["silhouette"], Proportions> = {
  hatchback: { L: 3765, H: 1535, WB: 2400, fo: 690, r: 300, gc: 170, noseH: 800, hoodH: 960, beltH: 990, aF: 0.33, bF: 0.52, cF: 0.86, dF: 0.975, tailH: 1180, roofDrop: 30, style: "hatch" },
  sedan: { L: 3993, H: 1532, WB: 2450, fo: 720, r: 300, gc: 170, noseH: 800, hoodH: 950, beltH: 990, aF: 0.3, bF: 0.45, cF: 0.7, dF: 0.86, tailH: 1060, roofDrop: 20, style: "sedan" },
  "compact-suv": { L: 3995, H: 1620, WB: 2498, fo: 760, r: 330, gc: 200, noseH: 880, hoodH: 1050, beltH: 1080, aF: 0.33, bF: 0.5, cF: 0.86, dF: 0.975, tailH: 1230, roofDrop: 50, style: "suv" },
  suv: { L: 4650, H: 1760, WB: 2741, fo: 900, r: 355, gc: 205, noseH: 960, hoodH: 1110, beltH: 1140, aF: 0.33, bF: 0.46, cF: 0.88, dF: 0.98, tailH: 1360, roofDrop: 30, style: "suv", rails: true },
  "coupe-suv": { L: 4308, H: 1630, WB: 2560, fo: 850, r: 345, gc: 208, noseH: 920, hoodH: 1070, beltH: 1100, aF: 0.32, bF: 0.46, cF: 0.64, dF: 0.97, tailH: 1130, roofDrop: 40, style: "coupe" },
  "boxy-suv": { L: 4340, H: 1700, WB: 2730, fo: 780, r: 355, gc: 205, noseH: 1000, hoodH: 1110, beltH: 1130, aF: 0.3, bF: 0.4, cF: 0.92, dF: 0.985, tailH: 1520, roofDrop: 0, style: "suv", rails: true },
};

function toShape(p: Proportions): Shape {
  const x0 = 320 - (p.L * K) / 2;
  const wf = x0 + p.fo * K;
  const y = (mm: number) => GROUND - mm * K;
  const x = (f: number) => x0 + f * p.L * K;
  return {
    x0,
    x1: x0 + p.L * K,
    wf,
    wr: wf + p.WB * K,
    r: p.r * K,
    bottom: y(p.gc) - 4,
    nose: y(p.noseH),
    hood: y(p.hoodH),
    belt: y(p.beltH),
    roof: y(p.H),
    rearRoof: y(p.H - p.roofDrop),
    a: x(p.aF),
    b: x(p.bF),
    c: x(p.cF),
    d: x(p.dF),
    tail: y(p.tailH),
    style: p.style,
    rails: p.rails,
  };
}

function bodyPath(s: Shape) {
  const arch = s.r + 6;
  const wy = GROUND - s.r + 2;
  const p: string[] = [];
  p.push(`M ${s.x0 + 10} ${s.bottom}`);
  p.push(`Q ${s.x0 - 4} ${s.bottom - 4} ${s.x0 - 2} ${s.nose + 20}`);
  p.push(`Q ${s.x0} ${s.nose} ${s.x0 + 22} ${s.nose - 3}`);
  p.push(`Q ${(s.x0 + s.a) / 2} ${s.hood - 2} ${s.a} ${s.hood}`);
  p.push(`Q ${s.a + (s.b - s.a) * 0.55} ${s.roof + 5} ${s.b} ${s.roof}`);
  p.push(`L ${s.c} ${s.rearRoof}`);
  if (s.style === "sedan") {
    p.push(`Q ${s.c + 30} ${s.rearRoof + 4} ${s.d} ${s.tail}`);
    p.push(`L ${s.x1 - 12} ${s.tail + 3}`);
    p.push(`Q ${s.x1} ${s.tail + 6} ${s.x1} ${s.tail + 22}`);
  } else if (s.style === "coupe") {
    p.push(`Q ${s.c + (s.d - s.c) * 0.55} ${s.rearRoof + 8} ${s.d} ${s.tail}`);
    p.push(`Q ${s.x1} ${s.tail + 4} ${s.x1} ${s.tail + 20}`);
  } else {
    p.push(`Q ${s.d - 6} ${s.rearRoof + 2} ${s.d} ${s.tail}`);
    p.push(`Q ${s.x1} ${s.tail + 8} ${s.x1} ${s.tail + 28}`);
  }
  p.push(`L ${s.x1 + 2} ${s.bottom - 12}`);
  p.push(`Q ${s.x1 + 2} ${s.bottom} ${s.x1 - 12} ${s.bottom}`);
  p.push(`L ${s.wr + arch} ${s.bottom}`);
  p.push(`L ${s.wr + arch} ${wy}`);
  p.push(`A ${arch} ${arch} 0 0 0 ${s.wr - arch} ${wy}`);
  p.push(`L ${s.wr - arch} ${s.bottom}`);
  p.push(`L ${s.wf + arch} ${s.bottom}`);
  p.push(`L ${s.wf + arch} ${wy}`);
  p.push(`A ${arch} ${arch} 0 0 0 ${s.wf - arch} ${wy}`);
  p.push(`L ${s.wf - arch} ${s.bottom}`);
  p.push("Z");
  return p.join(" ");
}

function glassPath(s: Shape) {
  const top = s.roof + 7;
  const rearX = s.style === "sedan" ? s.d - 20 : s.style === "coupe" ? s.c + (s.d - s.c) * 0.62 : s.d - 10;
  const rearY = s.style === "sedan" || s.style === "coupe" ? s.belt - 2 : s.belt - 4;
  return `M ${s.a + 16} ${s.belt} Q ${s.a + (s.b - s.a) * 0.6} ${top + 6} ${s.b + 6} ${top} L ${s.c - 6} ${s.rearRoof + 7} Q ${rearX - 12} ${s.rearRoof + 10} ${rearX} ${rearY} Z`;
}

function Wheel({ cx, r, id }: { cx: number; r: number; id: string }) {
  const cy = GROUND - r;
  const spokes = Array.from({ length: 5 }, (_, i) => {
    const ang = (i * 72 * Math.PI) / 180;
    return (
      <line
        key={i}
        x1={cx + Math.cos(ang) * r * 0.16}
        y1={cy + Math.sin(ang) * r * 0.16}
        x2={cx + Math.cos(ang) * r * 0.58}
        y2={cy + Math.sin(ang) * r * 0.58}
        stroke={`url(#${id}-rim)`}
        strokeWidth={r * 0.13}
        strokeLinecap="round"
      />
    );
  });
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0b0e13" />
      <circle cx={cx} cy={cy} r={r * 0.68} fill="#1c222c" />
      <circle cx={cx} cy={cy} r={r * 0.64} fill="none" stroke={`url(#${id}-rim)`} strokeWidth={r * 0.07} />
      {spokes}
      <circle cx={cx} cy={cy} r={r * 0.14} fill={`url(#${id}-rim)`} />
    </g>
  );
}

export function CarArt({
  silhouette,
  accent,
  electric = false,
  className,
  title,
}: {
  silhouette: Vehicle["silhouette"];
  accent: string;
  electric?: boolean;
  className?: string;
  title?: string;
}) {
  const id = useId().replace(/:/g, "");
  const s = toShape(PROPORTIONS[silhouette] ?? PROPORTIONS.suv);
  const doorX1 = s.a + (s.b - s.a) * 0.55 + 6;
  const doorX2 = (s.wf + s.wr) / 2 + 18;
  const lampY = s.nose + 4;

  return (
    <svg viewBox={`${(s.x0 - 26).toFixed(1)} ${(s.roof - 26).toFixed(1)} ${(s.x1 - s.x0 + 52).toFixed(1)} ${(GROUND + 18 - (s.roof - 26)).toFixed(1)}`} className={className} role="img" aria-label={title ?? "Vehicle illustration"}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={accent} stopOpacity="0.92" />
          <stop offset="0.45" stopColor={accent} />
          <stop offset="1" stopColor="#05070b" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a475c" />
          <stop offset="0.55" stopColor="#121925" />
          <stop offset="1" stopColor="#273246" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9edf3" />
          <stop offset="1" stopColor="#7d8796" />
        </linearGradient>
        <radialGradient id={`${id}-shadow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.45" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <path d={bodyPath(s)} />
        </clipPath>
      </defs>

      <ellipse cx={(s.x0 + s.x1) / 2} cy={GROUND + 2} rx={(s.x1 - s.x0) / 1.8} ry="14" fill={`url(#${id}-shadow)`} />

      <path d={bodyPath(s)} fill={`url(#${id}-body)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={s.x0 - 20} y={s.belt + 4} width={s.x1 - s.x0 + 40} height={(s.bottom - s.belt) * 0.45} fill={`url(#${id}-sheen)`} />
        <line x1={s.x0} y1={s.belt + 18} x2={s.x1} y2={s.belt + 14} stroke="#fff" strokeOpacity="0.22" strokeWidth="1.5" />
        <line x1={doorX1} y1={s.belt} x2={doorX1 + 4} y2={s.bottom - 6} stroke="#000" strokeOpacity="0.35" strokeWidth="1.2" />
        <line x1={doorX2} y1={s.belt - 2} x2={doorX2 + 2} y2={s.bottom - 8} stroke="#000" strokeOpacity="0.35" strokeWidth="1.2" />
        <rect x={s.x0 - 4} y={s.bottom - 14} width={s.x1 - s.x0 + 8} height="18" fill="#05070b" opacity="0.5" />
        {electric && <rect x={s.wf + s.r + 12} y={s.bottom - 12} width={s.wr - s.wf - 2 * s.r - 24} height="3" rx="1.5" fill="#2ad1c3" />}
      </g>

      <path d={glassPath(s)} fill={`url(#${id}-glass)`} />
      <line x1={doorX2 - 4} y1={s.belt} x2={doorX2 - 10} y2={s.roof + 8} stroke="#0a0f1a" strokeWidth="7" />

      {s.rails && <rect x={s.b + 20} y={s.roof - 6} width={s.c - s.b - 40} height="4" rx="2" fill="#0b0e13" />}

      <path d={`M ${s.x0 + 6} ${lampY} q 28 -6 54 -2 l -4 7 q -24 2 -48 2 z`} fill="#f4f7fb" opacity="0.95" />
      <path
        d={`M ${s.x1 - 2} ${s.tail + (s.style === "sedan" ? 12 : 18)} l -30 -2 l 2 7 l 28 2 z`}
        fill={electric ? "#2ad1c3" : "#e0262f"}
        opacity="0.95"
      />

      <Wheel cx={s.wf} r={s.r} id={id} />
      <Wheel cx={s.wr} r={s.r} id={id} />
    </svg>
  );
}
