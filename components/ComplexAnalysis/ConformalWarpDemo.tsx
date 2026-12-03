'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Complex } from '@/lib/complex/arithmetic';
import {
  crossesBranchCut,
  forwardMap,
  inverseMap,
  invertMobius,
  localAction,
  mobiusFromPoints,
  type ConformalMapId,
  type Mobius,
} from '@/lib/complex/conformal';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { GLSL_OKLAB_HUE, useShaderCanvas, type ShaderSurface } from './useShaderCanvas';

/* ------------------------------------------------------------------ */
/* Maps                                                                */
/* ------------------------------------------------------------------ */

interface MapInfo {
  label: string;
  formula: string;
  shaderId: number;
  domainHalf: number;
  imageHalf: number;
  note: string;
}

const MAPS: Record<ConformalMapId, MapInfo> = {
  square: {
    label: 'z²',
    formula: 'w = z²',
    shaderId: 0,
    domainHalf: 2,
    imageHalf: 4,
    note:
      'z and −z land on the same point, so only the bright right half-plane is painted on the right; the dim left half would cover the w-plane a second time. The imaginary axis folds onto the negative reals, and at the critical point z = 0 angles double.',
  },
  sqrt: {
    label: '√z',
    formula: 'w = √z',
    shaderId: 1,
    domainHalf: 4,
    imageHalf: 2,
    note:
      'The principal square root halves every angle about 0, squeezing the plane into the right half-plane. Crossing the branch cut on the negative real axis, √z jumps from the top edge of the image to the bottom edge.',
  },
  exp: {
    label: 'eᶻ',
    formula: 'w = eᶻ',
    shaderId: 2,
    domainHalf: 3.5,
    imageHalf: 6,
    note:
      'eᶻ repeats every 2πi, so only the bright strip −π < Im z ≤ π is painted on the right. Vertical lines become circles, horizontal lines become rays, and the strip covers every w except 0 exactly once.',
  },
  log: {
    label: 'log z',
    formula: 'w = log z',
    shaderId: 3,
    domainHalf: 4,
    imageHalf: 3.5,
    note:
      'The principal logarithm unrolls circles into vertical segments and rays into horizontal lines. Its image is the strip −π < Im w ≤ π; the branch cut on the negative real axis becomes the strip’s top and bottom edges.',
  },
  inverse: {
    label: '1/z',
    formula: 'w = 1/z',
    shaderId: 4,
    domainHalf: 2.5,
    imageHalf: 2.5,
    note:
      'Inversion swaps the inside and outside of the unit circle (and 0 with ∞), turning the picture inside out. Lines not through 0 become circles through 0.',
  },
  mobius: {
    label: 'Möbius',
    formula: 'w = (az + b)/(cz + d)',
    shaderId: 5,
    domainHalf: 2.5,
    imageHalf: 2.5,
    note:
      'A Möbius map is fixed by where it sends three points. Drag the numbered points in either plane. Circles and lines always go to circles and lines; at the start, the real axis goes to the unit circle and the upper half-plane fills the disk.',
  },
  joukowsky: {
    label: 'Joukowsky',
    formula: 'w = z + 1/z',
    shaderId: 6,
    domainHalf: 2.5,
    imageHalf: 3,
    note:
      'z and 1/z have the same image, so only the bright outside of the unit circle is painted on the right. It covers the whole w-plane except the slit from −2 to 2, which is where the unit circle goes. At z = ±1, where f′ = 0, angles double.',
  },
};

const MAP_ORDER: ConformalMapId[] = ['square', 'sqrt', 'exp', 'log', 'inverse', 'mobius', 'joukowsky'];

type Texture = 'checker' | 'polar' | 'picture';
const TEXTURE_IDS: Record<Texture, number> = { checker: 0, polar: 1, picture: 2 };
const PICTURE_HALF = 2;

type Triple = [Complex, Complex, Complex];
const DEFAULT_Z: Triple = [
  { re: -1, im: 0 },
  { re: 0, im: 0 },
  { re: 1, im: 0 },
];
const DEFAULT_W: Triple = [
  { re: 0, im: 1 },
  { re: -1, im: 0 },
  { re: 0, im: -1 },
];
const POINT_COLORS = ['#f43f5e', '#22d3ee', '#a3e635'];

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
uniform int u_panel;     // 0: z-plane (domain), 1: w-plane (image)
uniform int u_map;
uniform int u_tex;
uniform float u_half;
uniform float u_picHalf;
uniform vec2 u_mi[4];    // inverse Möbius coefficients a, b, c, d
uniform sampler2D u_pic;
const float PI = 3.141592653589793;
${GLSL_OKLAB_HUE}
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b) { float d = dot(b, b); return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / d; }
vec2 csqrt(vec2 z) {
  float r = length(z);
  float re = sqrt(max(0.0, (r + z.x) * 0.5));
  float im = sqrt(max(0.0, (r - z.x) * 0.5));
  return vec2(re, z.y < 0.0 ? -im : im);
}
vec2 cexp(vec2 z) { return exp(z.x) * vec2(cos(z.y), sin(z.y)); }
vec2 clog(vec2 z) { return vec2(log(length(z)), atan(z.y, z.x)); }

bool pullBack(vec2 w, out vec2 z) {
  if (u_map == 0) { z = csqrt(w); return true; }
  if (u_map == 1) { z = cmul(w, w); return w.x > 0.0; }
  if (u_map == 2) { z = clog(w); return dot(w, w) > 0.0; }
  if (u_map == 3) { z = cexp(w); return w.y > -PI && w.y <= PI; }
  if (u_map == 4) { z = cdiv(vec2(1.0, 0.0), w); return dot(w, w) > 0.0; }
  if (u_map == 5) { z = cdiv(cmul(u_mi[0], w) + u_mi[1], cmul(u_mi[2], w) + u_mi[3]); return true; }
  vec2 s = csqrt(cmul(w, w) - vec2(4.0, 0.0));
  z = 0.5 * (w + s);
  if (length(z) < 1.0) z = 0.5 * (w - s);
  return true;
}

// 1 inside the region whose picture the w-plane shows, 0 outside
float principal(vec2 z) {
  if (u_map == 0) return (z.x > 0.0 || (z.x == 0.0 && z.y >= 0.0)) ? 1.0 : 0.0;
  if (u_map == 2) return (z.y > -PI && z.y <= PI) ? 1.0 : 0.0;
  if (u_map == 6) return length(z) >= 1.0 ? 1.0 : 0.0;
  return 1.0;
}

float lineMask(vec2 dist, vec2 fw) {
  vec2 l = 1.0 - smoothstep(0.5 * fw, 1.5 * fw, dist);
  return max(l.x, l.y);
}

vec3 checker(vec2 z) {
  vec2 fw = max(fwidth(z), vec2(1e-7));
  float hue = z.x >= 0.0 ? (z.y >= 0.0 ? 0.9 : 5.5) : (z.y >= 0.0 ? 2.5 : 4.1);
  vec2 q = floor(z * 2.0);
  float parity = mod(q.x + q.y, 2.0);
  vec2 ab = 0.12 * vec2(cos(hue), sin(hue));
  vec3 light = oklabToSrgb(vec3(0.82, ab));
  vec3 dark = oklabToSrgb(vec3(0.55, ab));
  vec3 c = mix(light, dark, parity);
  // Soften the squares' edges where they shrink below a pixel
  vec2 e = abs(fract(z * 2.0 + 0.5) - 0.5) * 0.5;
  float blur = clamp(max(fw.x, fw.y) * 4.0, 0.0, 1.0);
  c = mix(c, 0.5 * (light + dark), blur);
  c = mix(c, 0.5 * (light + dark), 0.5 * lineMask(e, fw));
  vec2 g = abs(fract(z + 0.5) - 0.5);
  c = mix(c, vec3(0.08, 0.08, 0.16), 0.45 * lineMask(g, fw));
  c = mix(c, vec3(1.0), 0.85 * lineMask(abs(z), fw * 1.3));
  return c;
}

vec3 polar(vec2 z) {
  float r = length(z);
  float a = atan(z.y, z.x);
  float pix = max(length(fwidth(z)), 1e-7);
  float band = mod(floor(r * 2.0), 2.0);
  vec3 c = phaseColor(a, band > 0.5 ? 0.80 : 0.62);
  float ring = abs(fract(r * 2.0 + 0.5) - 0.5) * 0.5;
  float step = PI / 12.0;
  float ray = r * abs(sin(a - step * floor(a / step + 0.5)));
  float lines = max(1.0 - smoothstep(0.5 * pix, 1.5 * pix, ring), 1.0 - smoothstep(0.5 * pix, 1.5 * pix, ray));
  c = mix(c, vec3(0.08, 0.08, 0.16), 0.55 * lines * clamp(r * 8.0, 0.0, 1.0));
  return mix(c, vec3(0.5), clamp(pix * 3.0, 0.0, 1.0) * 0.6);
}

vec3 picture(vec2 z) {
  vec2 uv = z / (2.0 * u_picHalf) + 0.5;
  if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
    return texture(u_pic, vec2(uv.x, 1.0 - uv.y)).rgb;
  }
  return mix(vec3(0.06, 0.06, 0.14), checker(z), 0.3);
}

vec3 tex(vec2 z) {
  if (u_tex == 1) return polar(z);
  if (u_tex == 2) return picture(z);
  return checker(z);
}

void main() {
  vec2 p = (v_uv * 2.0 - 1.0) * u_half;
  vec3 col;
  if (u_panel == 0) {
    col = tex(p);
    col = mix(vec3(0.04, 0.04, 0.1), col, principal(p) > 0.5 ? 1.0 : 0.28);
  } else {
    vec2 z;
    bool ok = pullBack(p, z);
    col = ok ? tex(z) : vec3(0.04, 0.04, 0.1);
  }
  outColor = vec4(col, 1.0);
}`;

/* ------------------------------------------------------------------ */
/* The picture texture                                                 */
/* ------------------------------------------------------------------ */

let pictureCanvas: HTMLCanvasElement | null = null;

/** A winking face on a sky: asymmetric, so flips and rotations are easy to spot. */
function getPicture(): HTMLCanvasElement {
  if (pictureCanvas) return pictureCanvas;
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, S);
  sky.addColorStop(0, '#1e3a8a');
  sky.addColorStop(0.55, '#60a5fa');
  sky.addColorStop(0.551, '#4ade80');
  sky.addColorStop(1, '#166534');
  g.fillStyle = sky;
  g.fillRect(0, 0, S, S);
  // sun
  g.fillStyle = '#fde047';
  g.beginPath();
  g.arc(S * 0.84, S * 0.15, S * 0.09, 0, Math.PI * 2);
  g.fill();
  // face
  const cx = S / 2;
  const cy = S / 2;
  const R = S * 0.33;
  g.fillStyle = '#facc15';
  g.strokeStyle = '#1c1917';
  g.lineWidth = S * 0.018;
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // open eye (left) and winking eye (right)
  g.fillStyle = '#1c1917';
  g.beginPath();
  g.ellipse(cx - R * 0.38, cy - R * 0.28, R * 0.1, R * 0.17, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.lineCap = 'round';
  g.moveTo(cx + R * 0.22, cy - R * 0.26);
  g.quadraticCurveTo(cx + R * 0.38, cy - R * 0.4, cx + R * 0.54, cy - R * 0.26);
  g.stroke();
  // smile
  g.beginPath();
  g.arc(cx, cy + R * 0.05, R * 0.55, Math.PI * 0.15, Math.PI * 0.85);
  g.stroke();
  // red bow, top left
  g.fillStyle = '#ef4444';
  const bx = cx - R * 0.7;
  const by = cy - R * 0.78;
  g.beginPath();
  g.moveTo(bx, by);
  g.lineTo(bx - R * 0.3, by - R * 0.2);
  g.lineTo(bx - R * 0.3, by + R * 0.2);
  g.closePath();
  g.moveTo(bx, by);
  g.lineTo(bx + R * 0.3, by - R * 0.2);
  g.lineTo(bx + R * 0.3, by + R * 0.2);
  g.closePath();
  g.fill();
  g.beginPath();
  g.arc(bx, by, R * 0.08, 0, Math.PI * 2);
  g.fill();
  // a letter for orientation
  g.fillStyle = '#ffffff';
  g.font = `bold ${S * 0.14}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('F', S * 0.14, S * 0.85);
  pictureCanvas = c;
  return c;
}

const textures = new WeakMap<WebGL2RenderingContext, WebGLTexture>();
function pictureTexture(gl: WebGL2RenderingContext) {
  let t = textures.get(gl);
  if (t) return t;
  t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, getPicture());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  textures.set(gl, t);
  return t;
}

/* ------------------------------------------------------------------ */
/* Overlay geometry                                                    */
/* ------------------------------------------------------------------ */

const BOX = 400;
const mapper = (half: number) => ({
  x: (re: number) => ((re + half) / (2 * half)) * BOX,
  y: (im: number) => ((half - im) / (2 * half)) * BOX,
});

/** SVG path for the image of a polyline, broken at branch cuts and big jumps. */
function imagePath(
  id: ConformalMapId,
  mobius: Mobius,
  pts: Complex[],
  half: number,
): string {
  const m = mapper(half);
  let d = '';
  let pen = false;
  let prevZ: Complex | null = null;
  let prevW: Complex | null = null;
  for (const z of pts) {
    const w = forwardMap(id, z, mobius);
    const ok = Number.isFinite(w.re) && Number.isFinite(w.im) && Math.abs(w.re) < half * 6 && Math.abs(w.im) < half * 6;
    const jump =
      !prevW || !prevZ || crossesBranchCut(id, prevZ, z) || Math.hypot(w.re - prevW.re, w.im - prevW.im) > half * 0.6;
    if (!ok) {
      pen = false;
    } else {
      d += `${pen && !jump ? 'L' : 'M'}${m.x(w.re).toFixed(1)},${m.y(w.im).toFixed(1)}`;
      pen = true;
    }
    prevZ = z;
    prevW = ok ? w : null;
  }
  return d;
}

function segment(a: Complex, b: Complex, n: number): Complex[] {
  return Array.from({ length: n + 1 }, (_, k) => ({
    re: a.re + ((b.re - a.re) * k) / n,
    im: a.im + ((b.im - a.im) * k) / n,
  }));
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

type Drag = { panel: 'z' | 'w'; target: 'probe' | 0 | 1 | 2 };

const fmt = (x: number, d = 2) => {
  const s = x.toFixed(d);
  return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−');
};
const fmtC = (z: Complex) => `${fmt(z.re)} ${z.im < 0 ? '−' : '+'} ${fmt(Math.abs(z.im))}i`;

export function ConformalWarpDemo() {
  const [mapId, setMapId] = useState<ConformalMapId>('square');
  const [texture, setTexture] = useState<Texture>('checker');
  const [probe, setProbe] = useState<Complex>({ re: 0.9, im: 0.6 });
  const [probeSize, setProbeSize] = useState(0.3);
  const [showProbe, setShowProbe] = useState(true);
  const [zPts, setZPts] = useState<Triple>(DEFAULT_Z);
  const [wPts, setWPts] = useState<Triple>(DEFAULT_W);
  const dragRef = useRef<Drag | null>(null);
  const zSvg = useRef<SVGSVGElement>(null);
  const wSvg = useRef<SVGSVGElement>(null);

  const info = MAPS[mapId];
  const mobius = useMemo(() => mobiusFromPoints(zPts, wPts), [zPts, wPts]);
  const { canvasRef: domainCanvas, requestDraw: drawDomain, failed: domainFailed } = useShaderCanvas(FRAGMENT);
  const { canvasRef: imageCanvas, requestDraw: drawImage, failed: imageFailed } = useShaderCanvas(FRAGMENT);

  useEffect(() => {
    const inv = invertMobius(mobius);
    const render = (panel: number, half: number) => (s: ShaderSurface) => {
      const { gl, uniform } = s;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pictureTexture(gl));
      gl.uniform1i(uniform('u_pic'), 0);
      gl.uniform1i(uniform('u_panel'), panel);
      gl.uniform1i(uniform('u_map'), info.shaderId);
      gl.uniform1i(uniform('u_tex'), TEXTURE_IDS[texture]);
      gl.uniform1f(uniform('u_half'), half);
      gl.uniform1f(uniform('u_picHalf'), PICTURE_HALF);
      gl.uniform2fv(
        uniform('u_mi'),
        new Float32Array([inv.a.re, inv.a.im, inv.b.re, inv.b.im, inv.c.re, inv.c.im, inv.d.re, inv.d.im]),
      );
    };
    drawDomain(render(0, info.domainHalf));
    drawImage(render(1, info.imageHalf));
  }, [info, texture, mobius, drawDomain, drawImage]);

  /* ----- probe geometry ----- */
  const probeGeom = useMemo(() => {
    const s = probeSize;
    const lines: Complex[][] = [];
    for (let k = -2; k <= 2; k++) {
      const o = (k * s) / 2;
      lines.push(segment({ re: probe.re - s, im: probe.im + o }, { re: probe.re + s, im: probe.im + o }, 32));
      lines.push(segment({ re: probe.re + o, im: probe.im - s }, { re: probe.re + o, im: probe.im + s }, 32));
    }
    const arm = s * 0.9;
    const corner = s * 0.22;
    const arms = [
      segment(probe, { re: probe.re + arm, im: probe.im }, 24),
      segment(probe, { re: probe.re, im: probe.im + arm }, 24),
    ];
    const cornerPath = [
      ...segment({ re: probe.re + corner, im: probe.im }, { re: probe.re + corner, im: probe.im + corner }, 8),
      ...segment({ re: probe.re + corner, im: probe.im + corner }, { re: probe.re, im: probe.im + corner }, 8),
    ];
    return { lines, arms, cornerPath };
  }, [probe, probeSize]);

  const action = useMemo(() => localAction(mapId, probe, mobius), [mapId, probe, mobius]);
  const probeImage = forwardMap(mapId, probe, mobius);
  const critical = action.scale < 1e-3;
  const outside =
    (mapId === 'square' && probe.re < 0) ||
    (mapId === 'exp' && Math.abs(probe.im) > Math.PI) ||
    (mapId === 'joukowsky' && Math.hypot(probe.re, probe.im) < 1);

  /* ----- pointer handling ----- */
  const toWorld = (svg: SVGSVGElement, e: React.PointerEvent, half: number) => {
    const r = svg.getBoundingClientRect();
    return {
      p: {
        re: -half + ((e.clientX - r.left) / r.width) * 2 * half,
        im: half - ((e.clientY - r.top) / r.height) * 2 * half,
      },
      unitsPerPx: (2 * half) / r.width,
    };
  };

  const placeProbe = (panel: 'z' | 'w', p: Complex) => {
    if (panel === 'z') {
      const h = info.domainHalf * 0.98;
      setProbe({ re: Math.max(-h, Math.min(h, p.re)), im: Math.max(-h, Math.min(h, p.im)) });
    } else {
      const z = inverseMap(mapId, p, mobius);
      if (z && Number.isFinite(z.re) && Number.isFinite(z.im)) {
        const h = info.domainHalf * 0.98;
        setProbe({ re: Math.max(-h, Math.min(h, z.re)), im: Math.max(-h, Math.min(h, z.im)) });
      }
    }
  };

  const onDown = (panel: 'z' | 'w') => (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = panel === 'z' ? zSvg.current! : wSvg.current!;
    const half = panel === 'z' ? info.domainHalf : info.imageHalf;
    const { p, unitsPerPx } = toWorld(svg, e, half);
    const hit = (e.pointerType === 'touch' ? 26 : 16) * unitsPerPx;
    svg.setPointerCapture(e.pointerId);
    if (mapId === 'mobius') {
      const pts = panel === 'z' ? zPts : wPts;
      for (let k = 0; k < 3; k++) {
        if (Math.hypot(pts[k].re - p.re, pts[k].im - p.im) < hit) {
          dragRef.current = { panel, target: k as 0 | 1 | 2 };
          return;
        }
      }
    }
    if (!showProbe) return;
    dragRef.current = { panel, target: 'probe' };
    placeProbe(panel, p);
  };

  const onMove = (panel: 'z' | 'w') => (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.panel !== panel) return;
    const svg = panel === 'z' ? zSvg.current! : wSvg.current!;
    const half = panel === 'z' ? info.domainHalf : info.imageHalf;
    const { p } = toWorld(svg, e, half);
    if (drag.target === 'probe') {
      placeProbe(panel, p);
      return;
    }
    const k = drag.target;
    const set = panel === 'z' ? setZPts : setWPts;
    set((pts) => {
      // Keep the three points distinct, or the map is undefined
      if (pts.some((q, j) => j !== k && Math.hypot(q.re - p.re, q.im - p.im) < 0.05)) return pts;
      const next = [...pts] as Triple;
      next[k] = { re: Math.max(-half, Math.min(half, p.re)), im: Math.max(-half, Math.min(half, p.im)) };
      return next;
    });
  };

  const onUp = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = null;
    const svg = e.currentTarget;
    if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId);
  };

  /* ----- overlays ----- */
  const zm = mapper(info.domainHalf);
  const wm = mapper(info.imageHalf);
  const H = info.domainHalf;
  const IH = info.imageHalf;

  const axes = (m: ReturnType<typeof mapper>, half: number) => {
    const ticks = [];
    for (let t = -Math.floor(half); t <= Math.floor(half); t++) if (t !== 0) ticks.push(t);
    return (
      <g stroke="rgba(255,255,255,0.4)" strokeWidth={1} pointerEvents="none">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.x(t)} y1={m.y(0) - 4} x2={m.x(t)} y2={m.y(0) + 4} />
            <line x1={m.x(0) - 4} y1={m.y(t)} x2={m.x(0) + 4} y2={m.y(t)} />
          </g>
        ))}
      </g>
    );
  };

  const cutStyle = { stroke: '#f43f5e', strokeWidth: 3, strokeDasharray: '8 6' } as const;
  const edgeStyle = { stroke: 'white', strokeWidth: 1.5, strokeDasharray: '5 5', fill: 'none' } as const;
  const label = (x: number, y: number, text: string, color = 'white', anchor: 'start' | 'end' | 'middle' = 'start') => (
    <text
      x={x}
      y={y}
      fill={color}
      fontSize={13}
      fontWeight={600}
      textAnchor={anchor}
      stroke="rgba(0,0,0,0.8)"
      strokeWidth={3}
      paintOrder="stroke"
      pointerEvents="none"
    >
      {text}
    </text>
  );

  const domainMarks = (
    <g pointerEvents="none">
      {(mapId === 'sqrt' || mapId === 'log') && (
        <>
          <line x1={zm.x(-H)} y1={zm.y(0)} x2={zm.x(0)} y2={zm.y(0)} {...cutStyle} />
          {label(zm.x(-H) + 8, zm.y(0) - 10, 'branch cut', '#fda4af')}
        </>
      )}
      {mapId === 'square' && <line x1={zm.x(0)} y1={0} x2={zm.x(0)} y2={BOX} {...edgeStyle} />}
      {mapId === 'exp' && (
        <>
          <line x1={0} y1={zm.y(Math.PI)} x2={BOX} y2={zm.y(Math.PI)} {...edgeStyle} />
          <line x1={0} y1={zm.y(-Math.PI)} x2={BOX} y2={zm.y(-Math.PI)} {...edgeStyle} />
          {label(BOX - 8, zm.y(Math.PI) - 8, 'Im z = π', 'white', 'end')}
          {label(BOX - 8, zm.y(-Math.PI) + 18, 'Im z = −π', 'white', 'end')}
        </>
      )}
      {(mapId === 'joukowsky' || mapId === 'inverse') && (
        <circle cx={zm.x(0)} cy={zm.y(0)} r={zm.x(1) - zm.x(0)} {...edgeStyle} />
      )}
      {mapId === 'square' && (
        <>
          <circle cx={zm.x(0)} cy={zm.y(0)} r={5} fill="#fbbf24" stroke="black" />
          {label(zm.x(0) + 8, zm.y(0) + 18, 'f′ = 0', '#fde68a')}
        </>
      )}
      {mapId === 'joukowsky' &&
        [-1, 1].map((x) => (
          <g key={x}>
            <circle cx={zm.x(x)} cy={zm.y(0)} r={5} fill="#fbbf24" stroke="black" />
            {label(zm.x(x), zm.y(0) + 20, 'f′ = 0', '#fde68a', 'middle')}
          </g>
        ))}
    </g>
  );

  const imageMarks = (
    <g pointerEvents="none">
      {mapId === 'sqrt' && (
        <>
          <line x1={wm.x(0)} y1={0} x2={wm.x(0)} y2={BOX} {...cutStyle} />
          {label(wm.x(0) - 8, 20, 'image of the cut', '#fda4af', 'end')}
        </>
      )}
      {mapId === 'log' && (
        <>
          <line x1={0} y1={wm.y(Math.PI)} x2={BOX} y2={wm.y(Math.PI)} {...cutStyle} />
          <line x1={0} y1={wm.y(-Math.PI)} x2={BOX} y2={wm.y(-Math.PI)} {...cutStyle} />
          {label(8, wm.y(Math.PI) - 8, 'Im w = π (image of the cut)', '#fda4af')}
        </>
      )}
      {(mapId === 'square' || mapId === 'exp') && (
        <>
          <line x1={0} y1={wm.y(0)} x2={wm.x(0)} y2={wm.y(0)} {...edgeStyle} />
          {label(8, wm.y(0) - 8, mapId === 'square' ? 'image of the imaginary axis' : 'image of Im z = ±π')}
        </>
      )}
      {mapId === 'joukowsky' && (
        <>
          <line x1={wm.x(-2)} y1={wm.y(0)} x2={wm.x(2)} y2={wm.y(0)} stroke="white" strokeWidth={3} />
          {label(wm.x(0), wm.y(0) + 22, 'slit [−2, 2] = image of |z| = 1', 'white', 'middle')}
        </>
      )}
      {mapId === 'inverse' && <circle cx={wm.x(0)} cy={wm.y(0)} r={wm.x(1) - wm.x(0)} {...edgeStyle} />}
    </g>
  );

  const probeDomain = showProbe && (
    <g pointerEvents="none">
      {probeGeom.lines.map((l, i) => (
        <path
          key={i}
          d={l.map((p, k) => `${k ? 'L' : 'M'}${zm.x(p.re).toFixed(1)},${zm.y(p.im).toFixed(1)}`).join('')}
          stroke="rgba(10,10,26,0.85)"
          strokeWidth={1.4}
          fill="none"
        />
      ))}
      {probeGeom.arms.map((l, i) => (
        <path
          key={i}
          d={l.map((p, k) => `${k ? 'L' : 'M'}${zm.x(p.re).toFixed(1)},${zm.y(p.im).toFixed(1)}`).join('')}
          stroke="#fbbf24"
          strokeWidth={4}
          strokeLinecap="round"
          fill="none"
        />
      ))}
      <path
        d={probeGeom.cornerPath.map((p, k) => `${k ? 'L' : 'M'}${zm.x(p.re).toFixed(1)},${zm.y(p.im).toFixed(1)}`).join('')}
        stroke="#fbbf24"
        strokeWidth={2}
        fill="none"
      />
      <circle cx={zm.x(probe.re)} cy={zm.y(probe.im)} r={7} fill="white" stroke="black" strokeWidth={2} />
    </g>
  );

  const probeImageSvg = showProbe && (
    <g pointerEvents="none">
      {probeGeom.lines.map((l, i) => (
        <path key={i} d={imagePath(mapId, mobius, l, IH)} stroke="rgba(10,10,26,0.85)" strokeWidth={1.4} fill="none" />
      ))}
      {probeGeom.arms.map((l, i) => (
        <path
          key={i}
          d={imagePath(mapId, mobius, l, IH)}
          stroke="#fbbf24"
          strokeWidth={4}
          strokeLinecap="round"
          fill="none"
        />
      ))}
      <path d={imagePath(mapId, mobius, probeGeom.cornerPath, IH)} stroke="#fbbf24" strokeWidth={2} fill="none" />
      {Number.isFinite(probeImage.re) && (
        <circle cx={wm.x(probeImage.re)} cy={wm.y(probeImage.im)} r={7} fill="white" stroke="black" strokeWidth={2} />
      )}
    </g>
  );

  const mobiusPoints = (panel: 'z' | 'w') => {
    if (mapId !== 'mobius') return null;
    const pts = panel === 'z' ? zPts : wPts;
    const m = panel === 'z' ? zm : wm;
    return (
      <g pointerEvents="none">
        {pts.map((p, k) => (
          <g key={k} transform={`translate(${m.x(p.re)},${m.y(p.im)})`}>
            <circle r={10} fill={POINT_COLORS[k]} stroke="black" strokeWidth={2} />
            <text y={4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="black">
              {k + 1}
            </text>
          </g>
        ))}
      </g>
    );
  };

  const panelClass = 'absolute inset-0 h-full w-full touch-none select-none cursor-crosshair';
  const fail = (failed: boolean) =>
    failed && (
      <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted-foreground">
        This demo needs WebGL2, which this browser did not provide.
      </div>
    );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <div>
          <div className="mb-1 flex items-baseline justify-between text-xs text-muted-foreground">
            <span>z-plane (domain)</span>
            <span className="font-mono">
              [−{H}, {H}]²
            </span>
          </div>
          <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#0a0a1a]">
            <canvas ref={domainCanvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />
            {fail(domainFailed)}
            <svg
              ref={zSvg}
              viewBox={`0 0 ${BOX} ${BOX}`}
              className={panelClass}
              onPointerDown={onDown('z')}
              onPointerMove={onMove('z')}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              role="application"
              aria-label="Domain plane: drag to move the probe"
            >
              {axes(zm, H)}
              {domainMarks}
              {probeDomain}
              {mobiusPoints('z')}
            </svg>
          </div>
        </div>
        <div>
          <div className="mb-1 flex items-baseline justify-between text-xs text-muted-foreground">
            <span>
              w-plane (image of <span className="font-mono text-foreground">{info.formula}</span>)
            </span>
            <span className="font-mono">
              [−{IH}, {IH}]²
            </span>
          </div>
          <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#0a0a1a]">
            <canvas ref={imageCanvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />
            {fail(imageFailed)}
            <svg
              ref={wSvg}
              viewBox={`0 0 ${BOX} ${BOX}`}
              className={panelClass}
              onPointerDown={onDown('w')}
              onPointerMove={onMove('w')}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              role="application"
              aria-label="Image plane: drag to move the probe"
            >
              {axes(wm, IH)}
              {imageMarks}
              {probeImageSvg}
              {mobiusPoints('w')}
            </svg>
          </div>
        </div>
      </div>

      {showProbe && (
        <div className="grid grid-cols-2 gap-3 border-t px-4 py-3 sm:grid-cols-4">
          <DemoStat value={fmtC(probe)} label="probe z₀" />
          <DemoStat
            value={`${fmt(Math.abs(action.angleDeg), 1)}°`}
            label={critical ? 'angle between image arms (doubled: f′(z₀) = 0)' : 'angle between the image arms'}
            tone={critical ? 'rose' : 'emerald'}
          />
          <DemoStat value={critical ? '0' : `× ${fmt(action.scale, 2)}`} label="local stretch |f′(z₀)|" />
          <DemoStat value={critical ? '—' : `${fmt(action.rotationDeg, 1)}°`} label="local rotation arg f′(z₀)" />
        </div>
      )}

      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Map</span>
          <OptionGroup
            options={MAP_ORDER.map((id) => ({ value: id, label: MAPS[id].label }))}
            value={mapId}
            onValueChange={(id) => {
              setMapId(id);
              const h = MAPS[id].domainHalf * 0.9;
              setProbe((p) => ({ re: Math.max(-h, Math.min(h, p.re)), im: Math.max(-h, Math.min(h, p.im)) }));
            }}
            aria-label="Conformal map"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Picture</span>
          <OptionGroup
            options={[
              { value: 'checker' as const, label: 'Checkerboard' },
              { value: 'polar' as const, label: 'Polar grid' },
              { value: 'picture' as const, label: 'Winking face' },
            ]}
            value={texture}
            onValueChange={setTexture}
            aria-label="Picture"
          />
          <ToggleButton pressed={showProbe} onPressedChange={setShowProbe}>
            Probe
          </ToggleButton>
          {mapId === 'mobius' && (
            <ActionButton
              onClick={() => {
                setZPts(DEFAULT_Z);
                setWPts(DEFAULT_W);
              }}
            >
              Reset points
            </ActionButton>
          )}
        </div>
        {showProbe && (
          <LabeledSlider
            label="Probe size"
            value={probeSize}
            min={0.05}
            max={0.6}
            step={0.01}
            onValueChange={setProbeSize}
            displayValue={fmt(probeSize, 2)}
            className="max-w-sm"
          />
        )}
        <p className="text-sm text-foreground/80">{info.note}</p>
        {showProbe && outside && (
          <DemoNote>
            The probe is in the dim region, so its image lands on top of the picture painted from the bright region.
          </DemoNote>
        )}
        <DemoNote>
          Each pixel of the w-plane is colored by pulling it back through the inverse map to the z-plane, so the
          picture is warped exactly, pixel by pixel. The angle readout measures the image arms with f itself, not
          with a formula.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
