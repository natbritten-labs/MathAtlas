'use client';

import { useMemo, useRef, useState } from 'react';
import { CART, cartStep, fallRate, feedbackRoots, placeRoots, type State4 } from '@/lib/diff-equations/balance';
import { ActionButton, arrow, BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, Grip, ground, INK, Key, label, LabeledSlider, layout, Legend, line, OptionGroup, pieces, PlayButtons, Sliders, Stage, Stats, ToggleButton, useRunning, useSimLoop, type Axes } from '../shared/kit';

const H = 1 / 240;
const TRACK = 2.4;
const FORCE = 60;
const PLANE: Axes = { x: [-8, 4], y: [-6, 6], xTicks: [-8, -6, -4, -2, 0, 2, 4], yTicks: [-4, 0, 4], xName: 'real part: fades below 0, grows above', yName: 'imaginary part: swings', left: 30, bottom: 36 };
type Mode = 'hand' | 'machine';
interface World {
  s: State4;
  /** The last states, newest at the end, for an answer that comes late. */
  past: State4[];
  want: number;
  force: number;
  time: number;
  up: number;
  fallen: boolean;
  wind: number;
}
const fresh = (lean: number): World => ({ s: [0, 0, lean, 0], past: [], want: 0, force: 0, time: 0, up: 0, fallen: false, wind: 0 });
/** The broom: first under the reader's hand, then under a rule whose eigenvalues the reader places. */
export function BroomDemo() {
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<World>(fresh(0.32));
  const rest = useRef(0);
  const [, tick] = useState(0);
  const [mode, setMode] = useState<Mode>('machine');
  const [L, setL] = useState(1);
  const [pole, setPole] = useState<[number, number]>([-1.8, 1.4]);
  const [late, setLate] = useState(0);
  const [gusts, setGusts] = useState(true);
  const [held, setHeld] = useState(false);
  const [best, setBest] = useState(0);
  const [running, setRunning] = useRunning();
  const cart = useMemo(() => ({ ...CART, L }), [L]);
  // The reader places one pair; the other pair is kept faster, or slower-growing, than it.
  const K = useMemo(() => placeRoots(cart, [[pole[0], pole[1]], [Math.min(-3.5, pole[0] - 1.5), 0.6]]), [cart, pole]);
  const roots = useMemo(() => feedbackRoots(cart, K), [cart, K]);
  const falls = fallRate(cart);
  const w0 = world.current;
  const step = () => {
    const w = world.current;
    if (w.fallen) {
      // The broom swings down to the floor and stays there; the cart rolls to a stop.
      const [x, v, th] = w.s;
      w.s = [clamp(x + v * H, -TRACK, TRACK), v * 0.98, Math.sign(th) * Math.min(1.5, Math.abs(th) + 2.4 * H), 0];
      return;
    }
    w.past.push(w.s);
    if (w.past.length > 120) w.past.shift();
    const seen = w.past[Math.max(0, w.past.length - 1 - Math.round((late / 1000) / H))];
    let F: number;
    if (mode === 'machine') F = -(K[0] * seen[0] + K[1] * seen[1] + K[2] * seen[2] + K[3] * seen[3]);
    else F = held ? 120 * (w.want - w.s[0]) - 16 * w.s[1] : -16 * w.s[1];
    w.force = clamp(F, -FORCE, FORCE);
    let s = cartStep(cart, w.s, w.force, H);
    w.time += H;
    if (mode === 'machine' && gusts && Math.floor(w.time / 4) > Math.floor((w.time - H) / 4)) {
      w.wind = Math.floor(w.time / 4) % 2 ? 1 : -1;
      s = [s[0], s[1], s[2], s[3] + (w.wind * 0.9) / Math.sqrt(L)];
    }
    if (Math.abs(s[0]) > TRACK) s = [Math.sign(s[0]) * TRACK, 0, s[2], s[3]];
    w.s = s;
    if (mode === 'machine' || held || w.up > 0) w.up += H;
    if (Math.abs(s[2]) > 1.35) {
      w.fallen = true;
      if (mode === 'hand') setBest((b) => Math.max(b, w.up));
    }
  };
  useSimLoop((dt) => {
    // By hand, nothing moves until the cart has been taken hold of.
    if (mode === 'hand' && !held && !world.current.up) return;
    pieces(rest, dt, H, step, 24);
    tick((n) => (n + 1) % 1e6);
  }, running, box);
  const again = (m = mode) => {
    world.current = fresh(m === 'hand' ? 0.04 : 0.32);
    tick((n) => n + 1);
  };
  const kick = () => {
    const w = world.current;
    if (w.fallen) return again();
    w.s = [w.s[0], w.s[1], w.s[2], w.s[3] + 1.4 / Math.sqrt(L)];
  };
  const size = useRef<[number, number]>([360, 300]);
  const unit = (w: number) => w / (2 * TRACK + 0.9);
  const atX = (px: number) => clamp((px - size.current[0] / 2) / unit(size.current[0]), -TRACK, TRACK);
  const worst = Math.max(...roots.map((r) => r[0]));
  const delayTight = late / 1000 * falls;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={mode === 'hand' ? 'A broom on a cart. Drag anywhere to move the cart, or use the arrow keys.' : 'A broom on a cart, balanced by a rule'}
          height={(w) => clamp(w * 0.55, 270, 400)}
          onKeyDown={mode === 'hand' ? (e) => {
            const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (!d) return;
            e.preventDefault();
            setHeld(true);
            world.current.want = clamp(world.current.want + 0.12 * d, -TRACK, TRACK);
          } : undefined}
          pointer={mode === 'hand' ? {
            start: (px) => {
              if (world.current.fallen) again('hand');
              setHeld(true);
              world.current.want = atX(px);
              return {};
            },
            move: (px) => (world.current.want = atX(px)),
          } : undefined}
          draw={(ctx, w, h) => {
            size.current = [w, h];
            const u = unit(w);
            const [x, , th] = w0.s;
            const floor = h - 34;
            const [X, Y] = [w / 2 + x * u, floor - 24];
            ground(ctx, w / 2 - (TRACK + 0.3) * u, w / 2 + (TRACK + 0.3) * u, floor);
            for (const s of [-1, 1]) line(ctx, w / 2 + s * (TRACK + 0.3) * u, floor, w / 2 + s * (TRACK + 0.3) * u, floor - 20, INK.wall, 3);
            const draw = Math.min(L * u * 1.45, h - 82);
            const [tx, ty] = [X + draw * Math.sin(th), Y - draw * Math.cos(th)];
            line(ctx, X, Y, X, Y - draw, INK.grid, 1, [4, 5]);
            line(ctx, X, Y, tx, ty, INK.start, 5);
            const [ux, uy] = [Math.sin(th), -Math.cos(th)];
            ctx.fillStyle = '#d6a24a';
            ctx.beginPath();
            ctx.moveTo(tx - uy * 7, ty + ux * 7);
            ctx.lineTo(tx + uy * 7, ty - ux * 7);
            ctx.lineTo(tx + ux * 26 + uy * 14, ty + uy * 26 - ux * 14);
            ctx.lineTo(tx + ux * 26 - uy * 14, ty + uy * 26 + ux * 14);
            ctx.fill();
            ctx.fillStyle = INK.path;
            ctx.fillRect(X - 26, floor - 26, 52, 16);
            for (const s of [-15, 15]) disc(ctx, X + s, floor - 7, 6, INK.wall);
            disc(ctx, X, Y, 3.5, INK.background);
            if (Math.abs(w0.force) > 0.5 && !w0.fallen) arrow(ctx, X, floor - 44, X + w0.force * 2.2, floor - 44, INK.other, 2.4);
            const say = w0.fallen ? (mode === 'hand' ? 'down — tap to stand it up again' : 'the rule has lost it') : mode === 'hand' && !held && !w0.up ? 'drag the cart to begin' : '';
            if (say) label(ctx, say, w / 2, 22, INK.exact, 'center', BOLD);
            if (mode === 'hand' && (held || w0.up > 0)) label(ctx, `${fmt(w0.up, 1)} s`, 14, 20, INK.path, 'left', BOLD);
          }}
        />
      </div>
      {mode === 'machine' && (
        <Stage
          label="The four eigenvalues of the balanced broom in the complex plane. Drag the amber one."
          height={() => 230}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, PLANE);
            ctx.fillStyle = 'rgba(74, 222, 128, 0.08)';
            ctx.fillRect(c.left, c.top, c.X(0) - c.left, c.bottom - c.top);
            ctx.fillStyle = 'rgba(251, 113, 133, 0.1)';
            ctx.fillRect(c.X(0), c.top, c.right - c.X(0), c.bottom - c.top);
            c.upright(0, INK.axis, []);
            for (const s of [-1, 1]) c.dot(s * falls, 0, 'rgba(148, 163, 184, 0.7)', 4);
            for (const [a, b] of roots) c.dot(a, b, a < 0 ? INK.good : INK.warn, 6);
          }}
          overlay={(w, h) => {
            const p = layout(w, h, PLANE);
            const move = (a: number, b: number) => setPole([Math.round(clamp(a, -4, 1.2) * 20) / 20, Math.round(clamp(Math.abs(b), 0, 5) * 20) / 20]);
            return <Grip x={p.X(pole[0])} y={p.Y(pole[1])} colour={INK.start} name="Slowest pair of eigenvalues" value={`${fmt(pole[0], 2)} plus or minus ${fmt(pole[1], 2)} i`} onMove={(a, b) => move(p.atX(a), p.atY(b))} onNudge={(a, b) => move(pole[0] + 0.1 * a, pole[1] + 0.1 * b)} />;
          }}
        />
      )}
      <DemoControls>
        {mode === 'machine' && (
          <Legend>
            <Key colour={INK.start} dot>the pair you place</Key>
            <Key colour={INK.good} dot>fades: balance holds</Key>
            <Key colour={INK.warn} dot>grows: balance is lost</Key>
            <Key colour={INK.wall} dot>the broom without any help</Key>
            <Key colour={INK.other}>push on the cart</Key>
          </Legend>
        )}
        <OptionGroup aria-label="Who balances" options={[{ value: 'hand', label: 'Balance it yourself' }, { value: 'machine', label: 'Let a rule do it' }]} value={mode} onValueChange={(m) => { setMode(m); setHeld(false); setRunning(true); again(m); }} />
        <Sliders>
          <LabeledSlider label="Length of the broom" value={L} min={0.3} max={3} step={0.1} displayValue={`${fmt(L, 1)} m`} onValueChange={(v) => { setL(v); again(); }} />
          {mode === 'machine' && <LabeledSlider label="The rule sees things this late" value={late} min={0} max={300} step={10} displayValue={`${late} ms`} onValueChange={setLate} />}
        </Sliders>
        {mode === 'machine' && (
          <>
            <LabeledSlider label="Real part of the slowest pair" value={pole[0]} min={-4} max={1.2} step={0.05} displayValue={fmt(pole[0], 2)} onValueChange={(v) => setPole([v, pole[1]])} />
            <LabeledSlider label="Imaginary part of the slowest pair" value={pole[1]} min={0} max={5} step={0.05} displayValue={fmt(pole[1], 2)} onValueChange={(v) => setPole([pole[0], v])} />
          </>
        )}
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => again()}>Stand it up</ActionButton>
          {mode === 'machine' && <ActionButton onClick={kick}>Knock it</ActionButton>}
          {mode === 'machine' && <ToggleButton pressed={gusts} onPressedChange={setGusts} aria-label="A knock every four seconds">A knock every 4 s</ToggleButton>}
        </PlayButtons>
          <Stats>
            <DemoStat value={`${fmt(1000 / falls, 0)} ms`} label="a small lean grows e-fold in" />
            {mode === 'hand' ? <DemoStat value={`${fmt(best, 1)} s`} label="your record" /> : <DemoStat value={`${fmt((w0.s[2] * 180) / Math.PI, 1)}°`} label="lean now" />}
            {mode === 'machine' && <DemoStat value={`${fmt(w0.force, 0)} N`} label="push now" />}
          </Stats>
        <Callout>
          {mode === 'hand'
            ? `Move the cart under the way the broom is falling. ${L < 0.8 ? 'A short broom falls so fast that your hand is late. Try a longer one: it is easier, not harder.' : L > 1.7 ? 'A long broom falls slowly and gives you time to answer.' : 'A small lean grows e-fold in about a quarter of a second, which is close to a human reaction time. Try a much shorter and a much longer broom.'}`
            : Math.abs(worst) < 1e-6
              ? 'An eigenvalue lies exactly on the line, so a small lean does not fade. In theory the broom goes on swaying, and in practice this rule has no margin at all. Drag the amber point into the green half.'
            : worst > 0
              ? 'At least one eigenvalue lies in the red half, so some small lean grows and the balance is lost sooner or later. Drag the amber point back over the line.'
              : delayTight > 0.3
                ? `All four eigenvalues are in the green half, but they were worked out for a rule that sees at once. This one sees ${late} milliseconds late, while a lean grows e-fold in ${fmt(1000 / falls, 0)}. ${w0.fallen ? 'It has lost the broom.' : 'Watch whether it can keep up.'}`
                : `All four eigenvalues lie in the green half: every small lean fades, the slowest part by a factor e in ${fmt(-1 / worst, 1)} seconds. ${pole[1] > 2.5 ? 'The large imaginary part makes the broom sway on its way back.' : pole[0] > -0.6 ? 'So close to the line it takes its time.' : 'Knock it and watch.'}`}
        </Callout>
        <DemoNote>Full equations of an even rod of 0.2 kg hinged on a cart of 1 kg, without friction. The rule is push = −(k<sub>1</sub>·place + k<sub>2</sub>·speed + k<sub>3</sub>·lean + k<sub>4</sub>·rate of lean), with the four numbers worked out from the eigenvalues. The push is limited to {FORCE} N and the track to {2 * TRACK} m, so a very hard knock can beat any rule.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
