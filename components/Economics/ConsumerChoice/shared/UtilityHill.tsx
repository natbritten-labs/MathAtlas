'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  clearGroup,
  contourSegments,
  surfaceGeometry,
  surfaceMaterial,
  textSprite,
  tubeFromPoints,
  useThreeScene,
} from '@/components/Calculus/shared/three';
import { ECON } from '@/components/Economics/shared/palette';
import { bestBundle } from '@/lib/economics/consumer-choice/choice';
import { indifferenceCurve, mapLevels, mrs, utility, type Preference } from '@/lib/economics/consumer-choice/utility';
import { GOODS, fmt, money } from './chart';

/**
 * Utility as a landscape over the floor of bundles. Height is utility, so
 * every contour line of the hill, dropped onto the floor, is an indifference
 * curve. In 'map' mode a slider lifts a horizontal slice through the hill and
 * a transform reshapes the hill without moving a single floor contour
 * (utility is ordinal). In 'budget' mode a purple fence stands on the budget
 * line; the highest point along its top edge is the best affordable bundle,
 * and the contour through it touches the line on the floor.
 */

const HEIGHT = 440;
/** goods run from 0 to G on both floor axes */
const G = 14;
/** the floor spans S scene units */
const S = 4;
const K = S / G;
const Z_TOP = 2.4;

type Kind = 'cobb-douglas' | 'substitutes' | 'complements' | 'quasilinear';
type Transform = 'u' | 'square' | 'root';

const PREFS: Record<Kind, Preference> = {
  'cobb-douglas': { kind: 'cobb-douglas', a: 0.5 },
  substitutes: { kind: 'substitutes', a: 1, b: 1 },
  complements: { kind: 'complements', a: 1, b: 1 },
  quasilinear: { kind: 'quasilinear', a: 4 },
};

const KIND_LABELS: Record<Kind, string> = {
  'cobb-douglas': 'Cobb-Douglas',
  substitutes: 'Perfect substitutes',
  complements: 'Perfect complements',
  quasilinear: 'Quasilinear',
};

const TRANSFORMS: Record<Transform, { label: string; f: (u: number) => number }> = {
  u: { label: 'U', f: (u) => u },
  square: { label: 'U²', f: (u) => u * u },
  root: { label: '√U', f: (u) => Math.sqrt(Math.max(0, u)) },
};

const PINK = new THREE.Color(ECON.indifference);

/** Insert points along each segment so a Catmull-Rom tube follows corners closely. */
function densify(pts: [number, number][], step = 0.15): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let j = 0; j < n; j++) out.push([x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n]);
  }
  if (pts.length) out.push(pts[pts.length - 1]);
  return out;
}

export function UtilityHill({ mode }: { mode: 'map' | 'budget' }) {
  const [kind, setKind] = useState<Kind>('cobb-douglas');
  const [transform, setTransform] = useState<Transform>('u');
  const [level, setLevel] = useState(0.45);
  const [plane, setPlane] = useState(true);
  const [income, setIncome] = useState(18);
  const [px, setPx] = useState(2);
  const [py, setPy] = useState(3);

  const pref = PREFS[kind];
  const goods = GOODS[kind];
  const uMax = utility(pref, G, G);
  const u = level * uMax;
  const budget = { px, py, income };
  const best = bestBundle(pref, budget);
  const offChart = best.x > G || best.y > G;

  const stateRef = useRef({ kind, transform, level, plane, income, px, py, mode });
  stateRef.current = { kind, transform, level, plane, income, px, py, mode };

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [-1.2, -5.6, 5.2], target: [S / 2, S / 2, 0.8], minDistance: 3, maxDistance: 18 },
    ({ scene }) => {
      const world = new THREE.Group();
      const highlight = new THREE.Group();
      scene.add(world, highlight);

      // floor: outline and grid every 2 units of each good
      const floorPts: THREE.Vector3[] = [];
      for (let g = 0; g <= G; g += 2) {
        floorPts.push(new THREE.Vector3(g * K, 0, 0), new THREE.Vector3(g * K, S, 0));
        floorPts.push(new THREE.Vector3(0, g * K, 0), new THREE.Vector3(S, g * K, 0));
      }
      scene.add(
        new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(floorPts),
          new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.45 })
        )
      );
      const axisPts = [
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(S * 1.08, 0, 0),
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, S * 1.08, 0),
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, Z_TOP * 1.15),
      ];
      scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(axisPts), new THREE.LineBasicMaterial({ color: 0x94a3b8 })));
      const uLabel = textSprite('utility', { size: 0.26, color: '#e2e8f0' });
      uLabel.position.set(0, -0.15, Z_TOP * 1.22);
      scene.add(uLabel);

      let builtKey = '';
      let highlightKey = '';
      let zOf = (v: number) => v;

      const lift = (pts: [number, number][], p: Preference, dz: number): [number, number, number][] =>
        pts.map(([x, y]) => [x * K, y * K, zOf(utility(p, x, y)) + dz]);

      return () => {
        const s = stateRef.current;
        const p = PREFS[s.kind as Kind];
        const T = TRANSFORMS[s.transform as Transform].f;
        const top = utility(p, G, G);
        const zScale = Z_TOP / T(top);
        zOf = (v: number) => zScale * T(v);

        const key = `${s.kind}|${s.transform}`;
        if (key !== builtKey) {
          builtKey = key;
          highlightKey = '';
          clearGroup(world);
          const f = (sx: number, sy: number) => zOf(utility(p, sx / K, sy / K));
          const surface = new THREE.Mesh(
            surfaceGeometry(f, [0, S], [0, S], { n: 90, zRange: [0, Z_TOP] }),
            surfaceMaterial({ opacity: 0.88 })
          );
          world.add(surface);
          // the indifference map: contours on the hill and their shadows on the floor
          const levels = mapLevels(p, G, G, 8);
          const contours = contourSegments((x, y) => utility(p, x, y), [0, G], [0, G], levels, 110);
          const floor: number[] = [];
          const onHill: number[] = [];
          for (const { level: lv, segments } of contours) {
            const z = zOf(lv) + 0.012;
            for (const [x0, y0, x1, y1] of segments) {
              floor.push(x0 * K, y0 * K, 0.004, x1 * K, y1 * K, 0.004);
              onHill.push(x0 * K, y0 * K, z, x1 * K, y1 * K, z);
            }
          }
          const segs = (arr: number[], opacity: number) => {
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
            return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: PINK, transparent: true, opacity }));
          };
          world.add(segs(floor, 0.6), segs(onHill, 0.75));
          const g = GOODS[s.kind as Kind];
          const xl = textSprite(g.x.name.toLowerCase(), { size: 0.24 });
          xl.position.set(S * 1.12, -0.1, 0);
          const yl = textSprite(g.y.name.toLowerCase(), { size: 0.24 });
          yl.position.set(-0.1, S * 1.14, 0);
          world.add(xl, yl);
        }

        const hKey = `${key}|${s.mode}|${s.level}|${s.plane}|${s.income}|${s.px}|${s.py}`;
        if (hKey === highlightKey) return;
        highlightKey = hKey;
        clearGroup(highlight);

        const contourAt = (lv: number) => {
          const pts = indifferenceCurve(p, lv, G, G).filter(([, y]) => y < G * 0.999);
          if (pts.length < 2) return;
          const dense = densify(pts);
          highlight.add(tubeFromPoints(dense.map(([x, y]) => [x * K, y * K, 0.01]), ECON.indifference, 0.022));
          highlight.add(tubeFromPoints(lift(dense, p, 0.015), ECON.indifference, 0.026));
        };

        if (s.mode === 'map') {
          const lv = s.level * top;
          contourAt(lv);
          if (s.plane) {
            const slab = new THREE.Mesh(
              new THREE.PlaneGeometry(S * 1.04, S * 1.04),
              new THREE.MeshBasicMaterial({ color: 0xf0abfc, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
            );
            slab.position.set(S / 2, S / 2, zOf(lv));
            highlight.add(slab);
          }
          return;
        }

        // budget mode: the line on the floor, a curtain up to the hill, and its top edge
        const b = { px: s.px, py: s.py, income: s.income };
        const linePts: [number, number][] = [];
        for (let i = 0; i <= 160; i++) {
          const x = ((b.income / b.px) * i) / 160;
          const y = (b.income - b.px * x) / b.py;
          if (x <= G && y <= G) linePts.push([x, y]);
        }
        if (linePts.length >= 2) {
          highlight.add(tubeFromPoints(linePts.map(([x, y]) => [x * K, y * K, 0.012]), ECON.budget, 0.025));
          highlight.add(tubeFromPoints(lift(linePts, p, 0.01), ECON.budget, 0.028));
          const curtain: number[] = [];
          for (let i = 0; i < linePts.length - 1; i++) {
            const [x0, y0] = linePts[i];
            const [x1, y1] = linePts[i + 1];
            const z0 = zOf(utility(p, x0, y0));
            const z1 = zOf(utility(p, x1, y1));
            curtain.push(
              x0 * K, y0 * K, 0, x1 * K, y1 * K, 0, x1 * K, y1 * K, z1,
              x0 * K, y0 * K, 0, x1 * K, y1 * K, z1, x0 * K, y0 * K, z0
            );
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(curtain, 3));
          highlight.add(
            new THREE.Mesh(
              geo,
              new THREE.MeshBasicMaterial({ color: ECON.budget, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
            )
          );
        }
        const opt = bestBundle(p, b);
        if (opt.x <= G && opt.y <= G) {
          contourAt(opt.utility);
          const z = zOf(opt.utility);
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16), new THREE.MeshPhongMaterial({ color: ECON.equilibrium, emissive: 0x6b5a1e }));
          ball.position.set(opt.x * K, opt.y * K, z + 0.02);
          const foot = ball.clone();
          foot.scale.setScalar(0.7);
          foot.position.z = 0.02;
          const drop = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(opt.x * K, opt.y * K, 0), new THREE.Vector3(opt.x * K, opt.y * K, z)]),
            new THREE.LineDashedMaterial({ color: ECON.equilibrium, dashSize: 0.06, gapSize: 0.05 })
          );
          drop.computeLineDistances();
          highlight.add(ball, foot, drop);
        }
      };
    }
  );

  const curve = indifferenceCurve(pref, u, G, G).filter(([, y]) => y < G * 0.999);
  const examples = [0.2, 0.75].map((t) => curve[Math.floor(t * (curve.length - 1))]).filter(Boolean);

  const ratio = px / py;
  const m = mrs(pref, best.x, best.y);

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={
          mode === 'map'
            ? `Utility hill for ${KIND_LABELS[kind]} preferences over ${goods.x.name.toLowerCase()} and ${goods.y.name.toLowerCase()}, with its contour lines dropped onto the floor as indifference curves. Drag to rotate.`
            : `Utility hill with a fence along the budget line. The highest point of the fence is the best affordable bundle, ${fmt(best.x, 1)} ${goods.x.unit} and ${fmt(best.y, 1)} ${goods.y.unit}. Drag to rotate.`
        }
      />
      <DemoControls>
        <OptionGroup
          aria-label="Kind of preferences"
          options={(mode === 'map' ? (Object.keys(KIND_LABELS) as Kind[]) : (['cobb-douglas', 'substitutes', 'complements'] as Kind[])).map((k) => ({
            value: k,
            label: KIND_LABELS[k],
          }))}
          value={kind}
          onValueChange={setKind}
        />
        {mode === 'map' ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={fmt(u, 2)} label="utility of the slice" tone="fuchsia" />
              <DemoStat value={fmt(TRANSFORMS[transform].f(u), 2)} label={`its height on the ${TRANSFORMS[transform].label} hill`} />
              {examples.map(([x, y], i) => (
                <DemoStat key={i} value={`(${fmt(x, 1)}, ${fmt(y, 1)})`} label="a bundle on this curve" tone="fuchsia" />
              ))}
            </div>
            <DemoCallout tone="fuchsia">
              Every bundle on the bright curve gives the same utility, so the buyer is <em>indifferent</em> among them.
              Switch the height to {TRANSFORMS.square.label} or {TRANSFORMS.root.label}: the hill changes shape, but the
              floor map does not move. Only the ranking of bundles matters, which is why economists call utility{' '}
              <strong>ordinal</strong>.
            </DemoCallout>
            <div className="grid gap-3 sm:grid-cols-2">
              <LabeledSlider label="Slice height (utility level)" value={level} displayValue={`${Math.round(level * 100)}%`} min={0.05} max={0.95} step={0.01} tone="fuchsia" onValueChange={setLevel} />
              <div className="flex flex-wrap items-end gap-2">
                <OptionGroup
                  aria-label="Height of the hill"
                  options={(Object.keys(TRANSFORMS) as Transform[]).map((t) => ({ value: t, label: `height ${TRANSFORMS[t].label}` }))}
                  value={transform}
                  onValueChange={setTransform}
                />
                <ToggleButton pressed={plane} onPressedChange={setPlane}>
                  Slice plane
                </ToggleButton>
              </div>
            </div>
            <DemoNote>
              Drag to orbit, scroll or pinch to zoom. The hill never levels off: more of either good is always at least as
              good, so there is no summit, only higher and higher contours toward the far corner.
            </DemoNote>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={`${fmt(best.x, 1)}, ${fmt(best.y, 1)}`} label={`best bundle (${goods.x.unit}, ${goods.y.unit})`} tone="amber" />
              <DemoStat value={fmt(best.utility, 2)} label="utility at the top of the fence" tone="fuchsia" />
              <DemoStat value={Number.isFinite(m) ? fmt(m, 2) : '—'} label="MRS there" tone="fuchsia" />
              <DemoStat value={fmt(ratio, 2)} label="price ratio px / py" />
            </div>
            <DemoCallout tone="amber">
              {offChart
                ? 'The best bundle has moved off the edge of this hill; bring income down or a price up.'
                : best.solution === 'interior'
                  ? 'The top of the fence is where the pink contour just touches the budget line on the floor: a tangency, where the MRS equals the price ratio.'
                  : best.solution === 'kink'
                    ? 'The fence peaks right on the ridge of the hill, at the kink of an L-shaped contour: the buyer takes the goods in their fixed proportion.'
                    : best.solution === 'tie'
                      ? 'The fence is level along its whole length: with equal value per dollar, every bundle on the line is equally good.'
                      : 'The fence climbs all the way to one end. The best bundle is a corner: one good only, because it gives more utility per dollar everywhere on the line.'}
            </DemoCallout>
            <div className="grid gap-3 sm:grid-cols-3">
              <LabeledSlider label="Income" value={income} displayValue={money(income, 0)} min={8} max={28} step={1} onValueChange={setIncome} />
              <LabeledSlider label={`Price of ${goods.x.name.toLowerCase()}`} value={px} displayValue={money(px)} min={2} max={6} step={0.1} onValueChange={setPx} />
              <LabeledSlider label={`Price of ${goods.y.name.toLowerCase()}`} value={py} displayValue={money(py)} min={2} max={6} step={0.1} onValueChange={setPy} />
            </div>
            <DemoNote>
              Walking along the fence is walking along the budget line: every point is affordable and spends all the money.
              Its top edge rises while the contours you cross get higher and falls once they get lower again.
            </DemoNote>
          </>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
