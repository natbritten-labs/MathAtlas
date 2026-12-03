'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import { INK, clear, drawAxes, drawPoint, drawScreenText, makeView, ramp, useAnimationFrame, useCanvas } from '../../shared/plot';
import { clearGroup, surfaceMaterial, textSprite, useThreeScene } from '../../shared/three';
import { compile2, parse } from '@/lib/calculus/expr';
import { integrate2 } from '@/lib/calculus/numeric';
import { type Rect, type SampleRule, riemann2, riemannSamples } from '@/lib/calculus/doubleIntegrals';
import { fmt } from '../sceneKit';
import { gridGeometry, writeSurface } from '../landscape';
import { MathText } from '@/components/shared/MathText';

/**
 * The double integral as a limit of sums. The rectangle under z = f(x, y) is
 * cut into an n × n grid and each cell carries a prism whose height is f at
 * one sample point (a corner, the centre or a random point of the cell), so
 * the total volume of the prisms is the Riemann sum ∑ f(xᵢⱼ*, yᵢⱼ*) ΔA. As n
 * grows the prisms hug the surface and the sum approaches ∬_R f dA. The
 * log–log strip shows how fast: the error falls like 1/n for corners and
 * 1/n² for midpoints.
 */

const HEIGHT = 420;
const STRIP = 150;
const MAX_N = 60;
const SURF = 48;

interface Preset {
  label: string;
  value: string;
  rect: Rect;
  rectText: string;
}

const PRESETS: Preset[] = [
  { label: '16 − x² − 2y²', value: '16 - x^2 - 2y^2', rect: { x0: 0, x1: 2, y0: 0, y1: 2 }, rectText: '[0, 2] × [0, 2]' },
  { label: 'sin x sin y', value: 'sin(x) sin(y)', rect: { x0: 0, x1: Math.PI, y0: 0, y1: Math.PI }, rectText: '[0, π] × [0, π]' },
  { label: 'e^(−x²−y²)', value: 'e^(-x^2-y^2)', rect: { x0: -2, x1: 2, y0: -2, y1: 2 }, rectText: '[−2, 2] × [−2, 2]' },
  { label: '1 + x y²', value: '1 + x y^2', rect: { x0: 0, x1: 2, y0: -1, y1: 1 }, rectText: '[0, 2] × [−1, 1]' },
  { label: 'sin(x + y) (signed)', value: 'sin(x + y)', rect: { x0: 0, x1: Math.PI, y0: 0, y1: Math.PI }, rectText: '[0, π] × [0, π]' },
];

const RULES: { value: SampleRule; label: string }[] = [
  { value: 'corner', label: 'Lower-left corner' },
  { value: 'midpoint', label: 'Midpoint' },
  { value: 'random', label: 'Random point' },
];

export function RiemannPrisms() {
  const [src, setSrc] = useState(PRESETS[0].value);
  const [preset, setPreset] = useState(PRESETS[0]);
  const [n, setN] = useState(4);
  const [rule, setRule] = useState<SampleRule>('corner');
  const [surface, setSurface] = useState(true);
  const [seed, setSeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const rect = preset.rect;

  const f = useMemo(() => compile2(parse(src, ['x', 'y'])), [src]);
  const exact = useMemo(() => integrate2(f, rect.x0, rect.x1, rect.y0, rect.y1, 64), [f, rect]);
  // the scale of the picture: the largest |f| on a fine grid
  const zMax = useMemo(() => {
    let m = 0;
    for (let j = 0; j <= 60; j++)
      for (let i = 0; i <= 60; i++) {
        const v = Math.abs(f(rect.x0 + ((rect.x1 - rect.x0) * i) / 60, rect.y0 + ((rect.y1 - rect.y0) * j) / 60));
        if (Number.isFinite(v)) m = Math.max(m, v);
      }
    return m > 1e-9 ? m : 1;
  }, [f, rect]);
  const samples = useMemo(() => riemannSamples(f, rect, n, rule, seed), [f, rect, n, rule, seed]);
  const error = samples.sum - exact;

  // the error for every n with this rule, for the log–log strip
  const errors = useMemo(() => {
    const out: number[] = [];
    for (let k = 1; k <= MAX_N; k++) out.push(Math.abs(riemann2(f, rect, k, rule, seed) - exact));
    return out;
  }, [f, rect, rule, seed, exact]);

  // refine about eight steps a second
  const clock = useRef(0);
  useAnimationFrame((dt) => {
    clock.current += dt;
    if (clock.current < 0.12) return;
    clock.current = 0;
    if (n >= MAX_N) {
      setPlaying(false);
      return;
    }
    setN(n + 1);
  }, playing);

  const stateRef = useRef({ f, rect, zMax, samples, n, surface, version: 0 });
  stateRef.current = { f, rect, zMax, samples, n, surface, version: stateRef.current.version + 1 };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [6.6, -7.8, 5.8], target: [0, 0, 0.6] }, ({ scene }) => {
    const prisms = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
      new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 35, side: THREE.DoubleSide }),
      MAX_N * MAX_N
    );
    prisms.count = 0;
    prisms.frustumCulled = false;
    const tops = new THREE.Points(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_N * MAX_N * 3), 3)),
      new THREE.PointsMaterial({ color: INK.white, size: 0.06 })
    );
    tops.frustumCulled = false;
    const surfGeometry = gridGeometry(SURF);
    const surf = new THREE.Mesh(surfGeometry, surfaceMaterial({ opacity: 0.35 }));
    const floor = new THREE.Group();
    scene.add(prisms, tops, surf, floor);

    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    let seen = -1;
    let builtF: unknown = null;
    let builtRect: Rect | null = null;
    let builtZ = 0;
    // world → scene: the rectangle’s longer side spans 4.4 units, the largest |f| 2.4 units
    let k = 1;
    let kz = 1;
    let cx = 0;
    let cy = 0;

    return () => {
      const s = stateRef.current;
      if (s.version === seen) return;
      seen = s.version;
      const { rect: r } = s;
      if (s.f !== builtF || r !== builtRect || s.zMax !== builtZ) {
        builtF = s.f;
        builtRect = r;
        builtZ = s.zMax;
        cx = (r.x0 + r.x1) / 2;
        cy = (r.y0 + r.y1) / 2;
        k = 4.4 / Math.max(r.x1 - r.x0, r.y1 - r.y0);
        kz = 2.4 / s.zMax;
        writeSurface(
          surfGeometry,
          SURF,
          (u, v, out) => {
            const x = r.x0 + (r.x1 - r.x0) * u;
            const y = r.y0 + (r.y1 - r.y0) * v;
            const z = s.f(x, y);
            out[0] = (x - cx) * k;
            out[1] = (y - cy) * k;
            out[2] = Number.isFinite(z) ? z * kz : 0;
          },
          (_x, _y, z) => 0.5 + z / 4.8
        );
        // the floor rectangle with its corner coordinates
        clearGroup(floor);
        const hx = ((r.x1 - r.x0) / 2) * k;
        const hy = ((r.y1 - r.y0) / 2) * k;
        const outline = [
          [-hx, -hy], [hx, -hy], [hx, -hy], [hx, hy], [hx, hy], [-hx, hy], [-hx, hy], [-hx, -hy],
        ].map(([a, b]) => new THREE.Vector3(a, b, 0));
        floor.add(
          new THREE.LineSegments(
            new THREE.BufferGeometry().setFromPoints(outline),
            new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.6 })
          )
        );
        const label = (text: string, x: number, y: number) => {
          const sp = textSprite(text, { size: 0.24, font: '52px ui-sans-serif, system-ui' });
          sp.position.set(x, y, 0);
          floor.add(sp);
        };
        label(`x = ${fmt(r.x0, 2)}`, -hx, -hy - 0.4);
        label(`x = ${fmt(r.x1, 2)}`, hx, -hy - 0.4);
        label(`y = ${fmt(r.y1, 2)}`, hx + 0.6, hy);
        label('z = 0', -hx - 0.5, -hy);
      }
      surf.visible = s.surface;
      const { xs, ys, heights, dx, dy } = s.samples;
      const N = s.n;
      const tp = tops.geometry.getAttribute('position') as THREE.BufferAttribute;
      prisms.count = N * N;
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const idx = j * N + i;
          const h = heights[idx] * kz;
          const px = (r.x0 + (i + 0.5) * dx - cx) * k;
          const py = (r.y0 + (j + 0.5) * dy - cy) * k;
          // a hair of gap between prisms keeps the grid readable
          const gap = N > 30 ? 0.97 : 0.92;
          const zScale = Math.abs(h) < 1e-4 ? 1e-4 : h;
          matrix.makeScale(dx * k * gap, dy * k * gap, zScale);
          matrix.setPosition(px, py, 0);
          prisms.setMatrixAt(idx, matrix);
          if (heights[idx] >= 0) {
            const [cr, cg, cb] = ramp(0.5 + heights[idx] / (2 * s.zMax));
            color.setRGB(cr / 255, cg / 255, cb / 255);
          } else color.set('#fb7185');
          prisms.setColorAt(idx, color);
          tp.setXYZ(idx, (xs[idx] - cx) * k, (ys[idx] - cy) * k, h + 0.01);
        }
      prisms.instanceMatrix.needsUpdate = true;
      if (prisms.instanceColor) prisms.instanceColor.needsUpdate = true;
      tp.needsUpdate = true;
      tops.geometry.setDrawRange(0, N * N);
      tops.visible = N <= 30;
    };
  });

  // log–log error against n
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const pos = errors.filter((e) => e > 0);
      const lo = pos.length ? Math.log10(Math.min(...pos)) : -6;
      const hi = pos.length ? Math.log10(Math.max(...pos)) : 0;
      const view = makeView({ xMin: -0.08, xMax: Math.log10(MAX_N) + 0.08, yMin: lo - 0.4, yMax: hi + 0.4 }, width, height);
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'log₁₀ n', yLabel: 'log₁₀ |error|' });
      ctx.strokeStyle = INK.df;
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      errors.forEach((e, i) => {
        if (!(e > 0)) {
          started = false;
          return;
        }
        const px = view.sx(Math.log10(i + 1));
        const py = view.sy(Math.log10(e));
        if (started) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
        started = true;
      });
      ctx.stroke();
      const cur = errors[n - 1];
      if (cur > 0) drawPoint(ctx, view, Math.log10(n), Math.log10(cur), { color: INK.white, r: 5 });
      drawScreenText(ctx, `|Riemann sum − ∬ f dA| for n = 1 … ${MAX_N} (${rule})`, 8, 8, { color: INK.df });
      drawScreenText(ctx, 'slope −1: error ∝ 1/n   slope −2: error ∝ 1/n²', 8, 24, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
    },
    [errors, n, rule]
  );

  const callout = (() => {
    const cells = n * n;
    if (n === 1) return `One prism: the whole rectangle at a single height. Its volume f(x*, y*) × area = ${fmt(samples.sum, 4)} is a crude guess.`;
    const rel = Math.abs(exact) > 1e-9 ? Math.abs(error / exact) : NaN;
    const howGood = Number.isFinite(rel) ? `${(rel * 100).toPrecision(2)}% off` : `off by ${Math.abs(error).toPrecision(2)}`;
    const why =
      rule === 'midpoint'
        ? 'Sampling at the centre of each cell, the overshoot on one side of a cell nearly cancels the undershoot on the other, so the error falls like 1/n².'
        : rule === 'corner'
          ? 'Corner heights are biased on a sloping surface (every prism leans the same way), so the error typically falls only like 1/n.'
          : 'Random sample points give a slightly different sum each time; Reseed to draw new ones.';
    return `${cells.toLocaleString()} prisms of base ${fmt(samples.dx, 3)} × ${fmt(samples.dy, 3)}: the sum is ${fmt(samples.sum, 5)}, ${howGood}. ${why}`;
  })();

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="An n by n grid of prisms under the surface z = f(x, y); each prism’s height is f at a sample point in its cell."
      />
      <canvas
        ref={canvasRef}
        className="block w-full border-t border-white/5"
        style={{ height: STRIP }}
        role="img"
        aria-label="Log–log plot of the error of the Riemann sum against n."
      />
      <DemoControls>
        <FunctionInput
          label="f(x, y) ="
          value={src}
          vars={['x', 'y']}
          presets={PRESETS.map(({ label, value }) => ({ label, value }))}
          onChange={(s) => {
            setSrc(s);
            const p = PRESETS.find((q) => q.value === s);
            if (p) setPreset(p);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${n} × ${n}`} label={`prisms over R = ${preset.rectText}`} />
          <DemoStat value={fmt(samples.sum, 5)} label="Riemann sum ∑ f ΔA" tone="purple" />
          <DemoStat value={fmt(exact, 5)} label={<MathText>{'∬_R f dA'}</MathText>} tone="cyan" />
          <DemoStat value={Math.abs(error) < 5e-6 ? fmt(error, 6) : error.toPrecision(3).replace('-', '−')} label="error" tone="rose" />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <LabeledSlider label="n (cells per side)" value={n} displayValue={n} min={1} max={MAX_N} step={1} onValueChange={(v) => setN(Math.round(v))} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Sample point" value={rule} options={RULES} onValueChange={setRule} />
          <ActionButton
            primary
            onClick={() => {
              if (!playing && n >= MAX_N) setN(1);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Refine n → 60'}
          </ActionButton>
          {rule === 'random' && <ActionButton onClick={() => setSeed((s) => s + 1)}>Reseed</ActionButton>}
          <ToggleButton pressed={surface} onPressedChange={setSurface}>
            Surface
          </ToggleButton>
        </div>
        <DemoNote>
          The exact value is computed by 64 × 64-point Gauss–Legendre quadrature, which is accurate to many digits for
          smooth integrands. Prisms below the floor (rose) count negatively: the double integral is a signed volume, and
          for sin(x + y) on [0, π]² the two parts cancel exactly. Heights in 3D are scaled so the tallest prism fits;
          white dots mark the sample points (hidden above n = 30).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
