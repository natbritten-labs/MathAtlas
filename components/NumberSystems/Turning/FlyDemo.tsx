'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { randomSource, vecText } from '@/lib/number-systems/hypercomplex';
import { axisAngle, between, carry, conj, negate, slerp, times, turn, unitQ, type Quat, type Vec3 } from '@/lib/number-systems/quaternion';
import { arrowKey, Callout, disc, fade, INK, Keep, Key, label, Legend, line, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';
import { craft, ghost, makeEye, paintFaces, project, ring3, rolled, threads } from '../shared/space';

const DEG = 180 / Math.PI;
const BOXED = 9;
const STARS: Vec3[] = (() => { const r = randomSource(5); return Array.from({ length: 320 }, () => [0, 1, 2].map(() => (2 * r() - 1) * BOXED) as unknown as Vec3); })();
const goal = (n: number): Quat => { const r = randomSource(n * 31 + 2); return unitQ([r() - 0.2, 2 * r() - 1, 2 * r() - 1, 2 * r() - 1]); };
const START = times(times(turn([0, 1, 0], -0.75), turn([1, 0, 0], -0.3)), turn([0, 0, 1], 0.5));
const wrapBox = (v: number) => ((((v + BOXED) % (2 * BOXED)) + 2 * BOXED) % (2 * BOXED)) - BOXED;
const BUTTONS: { name: string; q: Quat; say: string }[] = [
  { name: 'i', q: turn([1, 0, 0], Math.PI), say: 'half a turn about the axis x' },
  { name: 'j', q: turn([0, 1, 0], Math.PI), say: 'half a turn about the upright axis' },
  { name: 'k', q: turn([0, 0, 1], Math.PI), say: 'half a turn about the axis z' },
  { name: '(1 + i)/√2', q: turn([1, 0, 0], Math.PI / 2), say: 'a quarter turn about the axis x' },
  { name: '(1 + j)/√2', q: turn([0, 1, 0], Math.PI / 2), say: 'a quarter turn about the upright axis' },
  { name: '(1 + i + j + k)/2', q: turn([1, 1, 1], (2 * Math.PI) / 3), say: 'a third of a turn about a diagonal, which carries x to y, y to z and z to x' },
];
export function FlyDemo() {
  const [q, setQ] = useState<Quat>(START);
  const [mission, setMission] = useState(1);
  const [say, setSay] = useState<string | null>(null);
  const [running, setRunning] = useRunning();
  const [, redraw] = useState(0);
  const drift = useRef<[number, number, number]>([0, 0, 0]);
  const glide = useRef<{ from: Quat; to: Quat; t: number } | null>(null);
  const box = useRef<HTMLCanvasElement>(null);
  const target = useMemo(() => goal(mission), [mission]);
  const show = glide.current ? slerp(glide.current.from, glide.current.to, glide.current.t) : q;
  useSimLoop((dt) => {
    const g = glide.current;
    if (g) { g.t = Math.min(1, g.t + dt * 1.4); if (g.t >= 1) glide.current = null; }
    if (running) {
      const nose = carry(g ? slerp(g.from, g.to, g.t) : q, [0, 0, 1]);
      drift.current = drift.current.map((v, i) => v - 1.7 * dt * nose[i]) as [number, number, number];
    }
    if (running || g) redraw((v) => v + 1);
  }, true, box);
  const move = (next: Quat, text: string | null) => {
    const still = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    glide.current = still ? null : { from: show, to: next, t: 0 };
    setQ(unitQ(next));
    setSay(text);
  };
  const { angle } = axisAngle(q);
  const [round, idle] = [Math.round(angle * DEG), angle < 0.005];
  const off = between(q, target);
  const needed = times(target, conj(q));
  const met = off < 0.08;
  const four = (v: Quat) => vecText(v, 2) || '0';
  const drag = (dx: number, dy: number) => { glide.current = null; setSay(null); setQ((v) => unitQ(rolled(makeEye(1, 1, 1), v, dx, dy))); };
  return (
    <DemoFrame>
      <Stage<{ x: number; y: number }>
        canvasRef={box}
        height={(w) => Math.min(430, Math.max(330, w * 0.62))}
        label={`A craft among stars, turned by ${Math.round(angle * DEG)} degrees from rest. Drag, or use the arrow keys, to turn it.`}
        onKeyDown={(e) => { const d = arrowKey(e); if (d) drag(12 * d[0], -12 * d[1]); }}
        pointer={{ start: (x, y) => ({ x, y }), move: (x, y, s) => { drag(x - s.x, y - s.y); s.x = x; s.y = y; } }}
        draw={(ctx, w, h) => {
          const e = makeEye(w, h, 1.5);
          for (const s of STARS) {
            const p = [0, 1, 2].map((i) => wrapBox(s[i] + drift.current[i])) as unknown as Vec3;
            const t = project(e, p);
            if (t.z > e.far * 0.7) continue;
            const glow = Math.max(0.3, 1 - Math.hypot(...p) / 17);
            disc(ctx, t.x, t.y, Math.max(0.7, 1.4 * t.k), `rgba(226, 232, 240, ${glow})`);
          }
          const { axis: a, angle: g } = axisAngle(show);
          if (g > 0.02) {
            threads(ctx, e, [a.map((v) => -1.42 * v) as unknown as Vec3, a.map((v) => 1.42 * v) as unknown as Vec3], fade(INK.exact, 0.5), 1.4, [6, 5]);
            const turnArc = ring3(a, 0.42, 0, g, 40).map((p) => p.map((v, i) => v + 1.25 * a[i]) as unknown as Vec3);
            threads(ctx, e, turnArc, INK.exact, 2.4);
          }
          paintFaces(ctx, e, [...craft(target, ghost(met ? INK.good : INK.third)), ...craft(show)]);
          // The four parts of the number as bars.
          const names = ['1', 'i', 'j', 'k'];
          names.forEach((n, i) => {
            const [x, y, len] = [30, h - 62 + i * 15, Math.min(90, w * 0.2)];
            label(ctx, n, 10, y, INK.text, 'left', SMALL);
            line(ctx, x, y, x + 2 * len, y, INK.grid, 6);
            line(ctx, x + len, y, x + len + len * show[i], y, i ? INK.out : INK.exact, 6);
          });
          label(ctx, met ? 'on target' : `${Math.round(off * DEG)}° off target`, w - 10, h - 14, met ? INK.good : INK.third, 'right', '600 13px ui-sans-serif, system-ui, sans-serif');
        }}
      />
      <Legend>
        <Key colour={INK.two}>one wing</Key>
        <Key colour={INK.one}>the other wing</Key>
        <Key colour={INK.exact}>the axis, and how far round it the craft has been turned</Key>
        <Key colour={INK.third}>the heading to match</Key>
      </Legend>
      <DemoControls>
        <Callout>
          {met ? <><strong>You are on target.</strong> The craft’s whole attitude is this one number: q = {four(q)}.</>
            : <><strong>q = {four(q)}.</strong> {idle ? `That is no turn at all.${q[0] < 0 ? ' Both 1 and −1 leave everything where it is.' : ''}` : q[0] > -0.005 ? `That one number says: turn by ${round}° about the white axis. The first part is the cosine of half that angle, and i, j and k share the sine of it out along the axis.` : `The craft stands ${round}° round the white axis, but the first part is negative. So this number says that it came the long way, by ${360 - round}° in the other direction. The number −q has all four signs changed and says ${round}°, and the craft stands the same.`}{say ? ` You multiplied by ${say}.` : ''}</>}
        </Callout>
        <p className="text-sm font-medium">Multiply q, from the left, by</p>
        <div className="flex flex-wrap gap-2">
          {BUTTONS.map((b) => <ActionButton key={b.name} onClick={() => move(times(b.q, q), `${b.name}: ${b.say}`)}>{b.name}</ActionButton>)}
          <ActionButton onClick={() => move(negate(q), '−1, which changes all four parts and does not move the craft at all')}>−1</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={met} onClick={() => move(target, `${four(unitQ(needed))}, the single turn that was missing`)}>Fly it for me</ActionButton>
          <ActionButton onClick={() => { setMission((v) => (v % 500) + 1); setSay(null); }}>New heading</ActionButton>
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => move(START, null)} />
        <DemoNote>
          Drag the picture to roll the craft under your finger. From any attitude to any other, one single turn is enough, and the number for it is the new q times the inverse of the old one: here {four(unitQ(needed))}. Turns are carried out as v → q v q<sup>−1</sup>, and a later turn is multiplied on from the left.
        </DemoNote>
        {(['one', 'i', 'j', 'k'] as const).map((n, i) => <Keep key={n} name={`craft ${n}`} value={q[i]} min={-1.001} max={1.001} onRestore={(v) => setQ((o) => o.map((t, m) => (m === i ? v : t)) as unknown as Quat)} />)}
      </DemoControls>
    </DemoFrame>
  );
}
