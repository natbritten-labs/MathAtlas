'use client';

import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { View3 } from '@/components/Cosmology/shared/View3';
import { cx, evalPoly, rollDown, type Complex } from '@/lib/number-systems/roots';
import { Callout, clamp, disc, glow, Grip, INK, Key, KeepPoint, LabeledSlider, Legend, makeView, Pair, Panel, paste, picture, PlayButtons, polyline, Stage } from '../shared/kit';
import { POLYS } from './polys';

const REACH = 2;
const N = 110;
type Land = 'five' | 'three' | 'four' | 'hills';
const NAMES: Record<Land, string> = { five: '|z^5 − z + 1|', three: '|z^3 − 2z + 1.5|', four: '|z^4 + (1 + i)z^2 − 1|', hills: 'ordinary hills' };
/** Hills with several valleys of different depths, none of them at height 0 but the deepest. */
const bumps = [[0.9, 0.7, 1.5, 0.5], [-1, 0.5, 1.1, 0.42], [-0.3, -1, 1.3, 0.5], [1.2, -0.9, 0.8, 0.4]];
export const hill = (x: number, y: number) => 2 + 0.12 * (x * x + y * y) - bumps.reduce((s, [a, b, d, r]) => s + d * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r)), 0);
/** The way down over the hills, by small steps against the slope. */
export function rollHills(z0: Complex, most = 4000): Complex[] {
  const path = [z0];
  let [x, y] = [z0.re, z0.im];
  for (let k = 0; k < most; k++) {
    const e = 1e-5;
    const [gx, gy] = [(hill(x + e, y) - hill(x - e, y)) / (2 * e), (hill(x, y + e) - hill(x, y - e)) / (2 * e)];
    if (Math.hypot(gx, gy) < 1e-4) break;
    x -= 0.012 * gx;
    y -= 0.012 * gy;
    if (k % 4 === 3) path.push(cx(x, y));
  }
  path.push(cx(x, y));
  return path;
}
const SCALE = 0.42;
/** Heights are shown as log(1 + h) for polynomials, which keeps their valleys and slopes in order. */
const heightOf = (land: Land) => { if (land === 'hills') return (x: number, y: number) => hill(x, y); const p = POLYS.find((v) => v.id === land)!.p; return (x: number, y: number) => { const v = evalPoly(p, cx(x, y)); return Math.hypot(v.re, v.im); }; };
const shown = (land: Land, h: number) => SCALE * (land === 'hills' ? h : Math.log(1 + h) * 1.35);
const tint = (t: number): [number, number, number] => { const c = [[88, 28, 135], [37, 99, 235], [34, 211, 238], [163, 230, 53], [253, 224, 71]]; const u = clamp(t, 0, 0.9999) * 4; const i = Math.floor(u); return [0, 1, 2].map((k) => Math.round(c[i][k] + (u - i) * (c[i + 1][k] - c[i][k]))) as [number, number, number]; };
export function LandscapeDemo() {
  const [land, setLand] = useState<Land>('five');
  const [from, setFrom] = useState<[number, number]>([1.35, -1.1]);
  const [t, setT] = useState(0.55);
  const [running, setRunning] = useState(false);
  const f = useMemo(() => heightOf(land), [land]);
  const path = useMemo(() => (land === 'hills' ? rollHills(cx(...from)) : rollDown(POLYS.find((v) => v.id === land)!.p, cx(...from))), [land, from]);
  const top = useMemo(() => Math.max(shown(land, f(-REACH, -REACH)), shown(land, f(REACH, REACH)), shown(land, f(REACH, 0))), [f, land]);
  const map = useMemo(() => picture(N, N, (d) => {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const [x, y] = [-REACH + ((i + 0.5) * 2 * REACH) / N, REACH - ((j + 0.5) * 2 * REACH) / N];
      const h = shown(land, f(x, y)) / top;
      const c = tint(h);
      const band = (h * 14) % 1 < 0.09 ? 0.6 : 1;
      d.set([c[0] * band, c[1] * band, c[2] * band, 255], 4 * (j * N + i));
    }
  }), [f, land, top]);
  const at = path[Math.min(path.length - 1, Math.floor(t * (path.length - 1)))];
  const end = path[path.length - 1];
  const low = f(end.re, end.im);
  const arrived = t >= 1;
  const live = useRef({ at, path, land, f });
  live.current = { at, path, land, f };
  const clock = useRef(t);
  clock.current = t;
  const build = () => {
    const root = new THREE.Group();
    const seg = 96;
    const g = new THREE.PlaneGeometry(2 * REACH, 2 * REACH, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const colours = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const h = shown(land, f(pos.getX(i), -pos.getZ(i)));
      pos.setY(i, h);
      const c = tint(h / top);
      const lin = new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
      colours.set([lin.r, lin.g, lin.b], 3 * i);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    g.computeVertexNormals();
    root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })));
    const lift = (z: Complex, up: number) => new THREE.Vector3(z.re, shown(land, f(z.re, z.im)) + up, -z.im);
    const every = Math.max(1, Math.floor(path.length / 160));
    const line = path.filter((_, i) => i % every === 0 || i === path.length - 1).map((z) => lift(z, 0.03));
    if (line.length > 1) root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line), new THREE.LineBasicMaterial({ color: 0xffffff })));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0x7f1d2d }));
    ball.name = 'ball';
    root.add(ball, new THREE.HemisphereLight(0xffffff, 0x223355, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(2, 4, 1.5);
    root.add(sun);
    root.position.y = -0.45;
    return root;
  };
  const last = useRef(0);
  const frame = (root: THREE.Object3D, dt: number) => {
    if (running) {
      clock.current = Math.min(1, clock.current + dt / 3.5);
      last.current += dt;
      if (last.current > 0.03 || clock.current >= 1) { last.current = 0; setT(clock.current); if (clock.current >= 1) setRunning(false); }
    }
    const z = live.current.at;
    root.getObjectByName('ball')?.position.set(z.re, shown(live.current.land, live.current.f(z.re, z.im)) + 0.08, -z.im);
  };
  const drop = (x: number, y: number) => { setRunning(false); setFrom([clamp(x, -REACH, REACH), clamp(y, -REACH, REACH)]); setT(0); };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The landscape. Drag to look round it">
          <View3 build={build} contentKey={`${land}|${from.join()}`} onFrame={frame} height={340} distance={5.4} label={`A landscape whose height over z is ${NAMES[land]}`} />
        </Panel>
        <Panel title="The same from above. Tap to drop the ball">
          <Stage
            height={() => 340}
            label={`A map of the landscape. The ball starts at ${from[0].toFixed(2)}, ${from[1].toFixed(2)} and ends at ${end.re.toFixed(2)}, ${end.im.toFixed(2)}.`}
            pointer={{ start: (x, y, w, h) => { const v = makeView(w, h, REACH * 1.03); drop(v.x(x), v.y(y)); return true; }, move: (x, y, _s, w, h) => { const v = makeView(w, h, REACH * 1.03); drop(v.x(x), v.y(y)); } }}
            draw={(ctx, w, h) => {
              const v = makeView(w, h, REACH * 1.03);
              paste(ctx, map, v.X(-REACH), v.Y(REACH), 2 * REACH * v.unit, 2 * REACH * v.unit, true);
              polyline(ctx, path.map((z) => [v.X(z.re), v.Y(z.im)]), INK.exact, 2.5);
              disc(ctx, v.X(end.re), v.Y(end.im), 4, INK.exact);
              glow(ctx, v.X(at.re), v.Y(at.im), 7, INK.bad);
            }}
            overlay={(w, h) => { const v = makeView(w, h, REACH * 1.03); return <Grip x={v.X(from[0])} y={v.Y(from[1])} colour={INK.exact} name="Where the ball is dropped" value={`${from[0].toFixed(2)}, ${from[1].toFixed(2)}`} onMove={(x, y) => drop(v.x(x), v.y(y))} onNudge={(x, y) => drop(from[0] + 0.1 * x, from[1] + 0.1 * y)} />; }}
          />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.bad}>the ball</Key>
        <Key colour={INK.exact}>its way down</Key>
        <Key colour="#581c87">low</Key>
        <Key colour="#fde047">high</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Landscape" value={land} onValueChange={(v) => { setLand(v); setT(0); setRunning(false); }} options={(Object.keys(NAMES) as Land[]).map((v) => ({ value: v, label: NAMES[v] }))} />
        <PlayButtons running={running} onToggle={() => { if (t >= 1) setT(0); setRunning(!running); }} onReset={() => { setRunning(false); setT(0); }} resetLabel="Back to the start">
          <ActionButton onClick={() => { setRunning(false); setT(1); }}>Let it settle</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Along the way" value={Math.round(100 * t)} min={0} max={100} displayValue={`${Math.round(100 * t)}%`} onValueChange={(v) => { setRunning(false); setT(v / 100); }} />
        <Callout tone={arrived ? (land === 'hills' && low > 0.35 ? 'rose' : 'emerald') : undefined}>
          {!arrived ? `Height of the ball now: ${f(at.re, at.im).toFixed(3)}. Let it roll and see where it comes to rest.`
            : land === 'hills' ? `The ball has come to rest at height ${low.toFixed(2)}. ${low > 0.35 ? 'It is not the lowest place, but every step from here leads up. Ordinary hills are full of such traps.' : 'This happens to be the deepest valley. From another start it would have been caught in a shallower one.'}`
              : <><strong>The ball has reached height 0, at z = {end.re.toFixed(3)} {end.im < 0 ? '−' : '+'} {Math.abs(end.im).toFixed(3)}i.</strong> That is a solution. Drop it anywhere else and it will find this one or another, for there is no other place to rest.</>}
        </Callout>
        <DemoNote>The height over z is the size of p(z). For the pictures of polynomials it is drawn on a logarithmic scale, which moves no valley. {land === 'hills' ? 'These hills are not made from a polynomial.' : 'Where the ground is level but not at 0, the ball looks round for a way down, and there always is one.'}</DemoNote>
        <KeepPoint name="ball" x={from[0]} y={from[1]} max={REACH * 1.5} onRestore={drop} />
      </DemoControls>
    </DemoFrame>
  );
}
