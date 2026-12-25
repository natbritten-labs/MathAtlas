'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { EXCESS, explain, type Idea, type Tuning } from '@/lib/relativity/apsides';
import { PLANETS } from '@/lib/relativity/gravity';
import { Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, polyline, sci, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const BODIES = PLANETS.filter((p) => EXCESS[p.name]);
const MERCURY = BODIES[0];
const TOP = 60;

/** Try to explain Mercury's extra 43 arcseconds without spoiling the other orbits. */
export function MercuryDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [idea, setIdea] = useState<Idea>('exponent');
  const [t, setT] = useState<Tuning>({ mass: 0.4, distance: 0.14, j2: 1.5e-4, delta: 0.8e-7 });
  const [q, setQ] = useState(5.2);
  const [running] = useRunning();
  useSimLoop((dt) => setQ((v) => v + dt), running, box);
  const answers = useMemo(() => BODIES.map((p) => explain(idea, t, p)), [idea, t]);
  const off = answers.map((v, i) => (v === null ? Infinity : (v - EXCESS[BODIES[i].name][0]) / EXCESS[BODIES[i].name][1]));
  const fits = off.map((v) => Math.abs(v) <= 2);
  const wrong = BODIES.filter((_, i) => !fits[i]).map((p) => p.name);
  const mercury = answers[0] ?? 0;
  const set = (k: keyof Tuning) => (v: number) => setT({ ...t, [k]: v });

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Mercury’s orbit, its turning greatly exaggerated">
            <Stage
              label="Mercury’s ellipse slowly turning"
              height={(w) => clamp(w * 0.85, 280, 360)}
              draw={(ctx, w, h) => {
                const u = Math.min(w, h) / 1.02;
                const [cx, cy] = [w / 2, h / 2];
                const { a, e } = MERCURY;
                const rate = (mercury / 43) * 0.2;
                const orbit = (turn: number) => Array.from({ length: 91 }, (_, k) => {
                  const f = (k * Math.PI) / 45;
                  const r = (a * (1 - e * e)) / (1 + e * Math.cos(f));
                  return [cx + u * r * Math.cos(f + turn), cy - u * r * Math.sin(f + turn)] as [number, number];
                });
                // One orbit a second and a bit; past orbits fade.
                const n = q / 1.3;
                const whole = Math.floor(n);
                for (let k = Math.max(0, whole - 9); k < whole; k++) {
                  ctx.globalAlpha = 0.14 + 0.06 * (k - whole + 9);
                  polyline(ctx, orbit(k * rate), INK.home, 1.2);
                  const p = orbit(k * rate)[0];
                  disc(ctx, p[0], p[1], 2.5, INK.data);
                }
                ctx.globalAlpha = 1;
                const f = 2 * Math.PI * (n - whole);
                polyline(ctx, orbit(whole * rate).slice(0, Math.max(1, Math.round((f * 45) / Math.PI) + 1)), INK.home, 2.2);
                const near = orbit(whole * rate)[0];
                line(ctx, cx, cy, near[0], near[1], INK.data, 1.4, [4, 3]);
                disc(ctx, near[0], near[1], 4, INK.data);
                const r = (a * (1 - e * e)) / (1 + e * Math.cos(f));
                disc(ctx, cx + u * r * Math.cos(f + whole * rate), cy - u * r * Math.sin(f + whole * rate), 6, INK.home);
                if (idea === 'flat-sun') {
                  ctx.fillStyle = INK.mass;
                  ctx.beginPath();
                  ctx.ellipse(cx, cy, 15, 9, 0, 0, 2 * Math.PI);
                  ctx.fill();
                } else disc(ctx, cx, cy, 11, INK.mass);
                if (idea === 'vulcan') {
                  ctx.strokeStyle = INK.mover;
                  ctx.setLineDash([3, 4]);
                  ctx.beginPath();
                  ctx.arc(cx, cy, u * t.distance, 0, 2 * Math.PI);
                  ctx.stroke();
                  ctx.setLineDash([]);
                  const g = 2.6 * q * (0.387 / t.distance) ** 1.5;
                  disc(ctx, cx + u * t.distance * Math.cos(g), cy - u * t.distance * Math.sin(g), clamp(3 + 1.6 * Math.cbrt(t.mass), 3, 7), INK.mover);
                }
              }}
            />
          </Panel>
          <Panel title="Turning left unexplained by Newton" tone={INK.data}>
            <Stage
              label="Measured and predicted extra turning of four orbits"
              height={(w) => clamp(w * 0.85, 280, 360)}
              draw={(ctx, w, h) => {
                const p = makePlot(w, h, [0, TOP], [0, 4], { left: 66, right: 16, top: 12, bottom: 42 });
                for (let v = 0; v <= TOP; v += 20) {
                  line(ctx, p.x(v), p.top, p.x(v), p.top + p.height, v ? INK.grid : INK.axis);
                  label(ctx, `${v}″`, p.x(v), p.top + p.height + 12, INK.dim, 'center', SMALL);
                }
                label(ctx, 'arcseconds in a century', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
                BODIES.forEach((b, i) => {
                  const y = p.y(3.5 - i);
                  const [v, err] = EXCESS[b.name];
                  label(ctx, b.name, p.left - 8, y, INK.text, 'right', SMALL);
                  const a = answers[i];
                  if (a === null) label(ctx, 'crosses the new planet', p.x(16), y - 13, INK.mover, 'left', SMALL);
                  else {
                    const x = p.x(clamp(a, 0, TOP));
                    ctx.fillStyle = fits[i] ? 'rgba(45,212,191,0.5)' : 'rgba(148,163,184,0.4)';
                    ctx.fillRect(p.left, y - 9, x - p.left, 18);
                    line(ctx, x, y - 13, x, y + 13, fits[i] ? INK.exact : INK.old, 3);
                    if (a > TOP) label(ctx, `${fmt(a, 0)}″ →`, p.left + p.width - 4, y - 19, INK.dim, 'right', SMALL);
                  }
                  line(ctx, p.x(v - err), y, p.x(v + err), y, INK.data, 2.4);
                  disc(ctx, p.x(v), y, 4.5, INK.data);
                });
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>measured, with its error</Key>
          <Key colour={INK.exact}>your idea, agreeing</Key>
          <Key colour={INK.old}>your idea, failing</Key>
        </Legend>
        <OptionGroup aria-label="Explanation" value={idea} onValueChange={setIdea} options={[{ value: 'vulcan', label: 'A hidden planet' }, { value: 'flat-sun', label: 'A flattened Sun' }, { value: 'exponent', label: 'Not quite 1/r²' }, { value: 'einstein', label: 'Curved spacetime' }]} />
        {idea === 'vulcan' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="Its mass, in Earths" value={t.mass} min={0} max={6} step={0.01} displayValue={fmt(t.mass, 2)} onValueChange={set('mass')} />
            <LabeledSlider label="Its distance from the Sun" value={t.distance} min={0.05} max={0.26} step={0.005} displayValue={`${fmt(t.distance, 3)} AU`} onValueChange={set('distance')} />
          </div>
        )}
        {idea === 'flat-sun' && <LabeledSlider label="Flattening of the Sun, J₂" value={t.j2} min={0} max={6e-4} step={1e-6} displayValue={withMath(sci(t.j2))} onValueChange={set('j2')} />}
        {idea === 'exponent' && <LabeledSlider label="Gravity falls off as one over r to the power" value={t.delta} min={0} max={3e-7} step={1e-9} displayValue={`2.${(t.delta * 1e9).toFixed(0).padStart(9, '0')}`} onValueChange={set('delta')} />}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(mercury, idea === 'einstein' ? 2 : 1)}″`} label="for Mercury, per century" />
          <DemoStat value={`${fits.filter(Boolean).length} of 4`} label="orbits explained" alarming={!fits.every(Boolean)} />
        </div>
        <Callout>
          {idea === 'einstein' ? (
            <>Nothing to adjust. The Sun’s mass and the size of each orbit go in, and all four come out right. When Einstein got 43″ in November 1915, he told a friend, he was beside himself with joy for days.</>
          ) : !fits[0] ? (
            <>{mercury < 43 ? 'Too little' : 'Too much'} for Mercury, which needs 43″. Move the slider until Mercury fits, then look at the others.</>
          ) : idea === 'vulcan' ? (
            <>Mercury is satisfied{wrong.length ? `, but not ${wrong.join(' or ')}` : ', and the others can just about live with it'}. Urbain Le Verrier, who had found Neptune this way, proposed it in 1859, and it was named Vulcan. A planet of {fmt(t.mass, 2)} Earths that close would shine beside the Sun in every eclipse. Nobody has ever found it.</>
          ) : idea === 'flat-sun' ? (
            <>Mercury fits with J₂ = {sci(t.j2)}{wrong.length ? `, though ${wrong.join(' and ')} would not` : ''}. But sound waves running through the Sun show how it is built, and give 2.2 × 10<sup>−7</sup>, more than a thousand times too little.</>
          ) : (
            <>Mercury fits with an exponent of 2.{(t.delta * 1e9).toFixed(0).padStart(9, '0')}. Asaph Hall proposed this in 1894. {wrong.length ? `But then ${wrong.join(' and ')} would turn too fast.` : 'The other orbits are at the edge of what was measured.'}</>
          )}
        </Callout>
        <p className="text-xs text-muted-foreground">Mercury’s ellipse turns by 575″ a century in all. Venus, Jupiter and the other planets account for 532″ of it, and the 43″ shown here are what remains. The measured values are the ones A. P. French collected in 1979, reprinted in <a className="underline" href="https://arxiv.org/abs/2402.04643" target="_blank" rel="noreferrer">arXiv:2402.04643</a>. Modern radar and spacecraft tracking agree with Einstein far more closely.</p>
      </DemoControls>
    </DemoFrame>
  );
}
