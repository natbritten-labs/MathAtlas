'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { dimming, history, hubbleTime, STANDARD, supernovaChi2, type Universe } from '@/lib/relativity/cosmology';
import { UNION3_INVERSE_COVARIANCE, UNION3_MU, UNION3_Z } from '@/lib/relativity/data/union3';
import { Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, polyline, SMALL, Stage } from '../shared/kit';

const make = (matter: number, dark: number, w0 = -1, radiation = 9.2e-5): Universe => ({ matter, dark, w0, wa: 0, radiation, h0: 67.4 });
const PRESETS = [
  { value: 'matter', label: 'Matter only', u: make(1, 0) },
  { value: 'empty', label: 'Nearly empty', u: make(0.02, 0) },
  { value: 'ours', label: 'Ours', u: STANDARD },
  { value: 'crunch', label: 'Big crunch', u: make(2.2, 0) },
  { value: 'bounce', label: 'No beginning', u: make(0.2, 1.75) },
  { value: 'rip', label: 'Big rip', u: make(0.3, 0.7, -1.6) },
] as const;
/** One standard error for each supernova point, from the diagonal of the inverse covariance (a lower bound on the scatter shown). */
const ERRORS = UNION3_Z.map((_, i) => 1 / Math.sqrt(UNION3_INVERSE_COVARIANCE[(i * (i + 1)) / 2 + i]));
const ZS = Array.from({ length: 80 }, (_, i) => 0.03 * Math.exp((i / 79) * Math.log(2.45 / 0.03)));
/** What everything is compared with: a universe that neither speeds up nor slows down. */
const COASTING = make(0, 0, -1, 0);

/** Fill a universe and run its whole history, with real supernovae as the judge. */
export function FriedmannExplorer() {
  const [u, setU] = useState<Universe>(PRESETS[0].u);
  // The last universe set by hand, so that its button can bring it back.
  const [own, setOwn] = useState<Universe>(() => make(0.3, 0.3));
  const h = useMemo(() => history(u, 5), [u]);
  const sn = useMemo(() => supernovaChi2(u), [u]);
  const model = useMemo(() => dimming(u, ZS), [u]);
  const base = useMemo(() => ({ curve: dimming(COASTING, ZS), data: dimming(COASTING, UNION3_Z) }), []);
  const T = hubbleTime(u.h0);
  const age = h.age * T;
  const total = u.matter + u.dark + u.radiation;
  const shape = Math.abs(total - 1) < 0.005 ? 'flat' : total > 1 ? 'closed, like a ball' : 'open, like a saddle';
  const preset = PRESETS.find((p) => p.u === u)?.value ?? 'own';
  const fits = sn.chi2 < 33;
  // Of the small changes to hand, the one that helps most, and whether distant supernovae would look too bright.
  const [help, bright] = useMemo(() => {
    const tries = ([['less matter', { matter: Math.max(0, u.matter - 0.03) }, true], ['more matter', { matter: u.matter + 0.03 }, false], ['more dark energy', { dark: u.dark + 0.03 }, true], ['less dark energy', { dark: u.dark - 0.03 }, false]] as const)
      .map(([name, change, tooBright]) => [name, tooBright, supernovaChi2({ ...u, ...change }).chi2] as const);
    const best = tries.reduce((a, b) => (b[2] < a[2] ? b : a));
    return [best[0], best[1]] as const;
  }, [u]);
  const set = (k: keyof Universe) => (v: number) => {
    const next = { ...u, [k]: v };
    setU(next);
    setOwn(next);
  };

  return (
    <DemoFrame>
      <Pair>
        <Panel title="The size of the universe through time" tone={INK.mover}>
          <Stage
            label="Scale factor against time"
            height={(w) => clamp(w * 0.85, 290, 380)}
            draw={(ctx, w, hh) => {
              const p = makePlot(w, hh, [-22, 34], [0, 3.2], { left: 34, right: 10, top: 28, bottom: 40 });
              label(ctx, 'distances, today = 1', 8, 13, INK.dim, 'left', SMALL);
              for (const v of [0, 1, 2, 3]) {
                line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
                label(ctx, String(v), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
              }
              for (const v of [-20, -10, 0, 10, 20, 30]) label(ctx, v === 0 ? 'now' : v > 0 ? `+${v}` : `−${-v}`, p.x(v), p.y(0) + 12, INK.dim, 'center', SMALL);
              label(ctx, 'billions of years', p.left + p.width / 2, hh - 9, INK.dim, 'center', SMALL);
              ctx.save();
              ctx.beginPath();
              ctx.rect(p.left, p.top, p.width, p.height + 2);
              ctx.clip();
              line(ctx, p.x(0), p.top, p.x(0), p.y(0), INK.axis, 1, [4, 4]);
              line(ctx, p.x(-T), p.y(0), p.x(2.2 * T), p.y(3.2), INK.old, 1.4, [5, 4]);
              polyline(ctx, h.points.map((q) => [p.x(clamp(q.t * T, -60, 80)), p.y(Math.min(8, q.a))]), INK.mover, 3);
              ctx.restore();
              disc(ctx, p.x(0), p.y(1), 6, INK.event);
              if (h.beginning === 'bang') disc(ctx, p.x(-age), p.y(0), 6, INK.light);
              if (h.ending === 'crunch' && h.left * T < 34) disc(ctx, p.x(h.left * T), p.y(0), 6, INK.data);
            }}
          />
        </Panel>
        <Panel title="How faint real supernovae look" tone={INK.data}>
          <Stage
            label="Supernova brightness against redshift, compared with a coasting universe"
            height={(w) => clamp(w * 0.85, 290, 380)}
            draw={(ctx, w, hh) => {
              const p = makePlot(w, hh, [Math.log(0.04), Math.log(2.5)], [-0.75, 0.45], { left: 40, right: 12, top: 28, bottom: 40 });
              label(ctx, 'fainter ↑ than in a coasting universe (magnitudes)', 8, 13, INK.dim, 'left', SMALL);
              for (const v of [-0.6, -0.4, -0.2, 0, 0.2, 0.4]) {
                line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
                label(ctx, v ? fmt(v, 1) : '0', p.left - 6, p.y(v), INK.dim, 'right', SMALL);
              }
              for (const z of [0.05, 0.1, 0.2, 0.5, 1, 2]) label(ctx, String(z), p.x(Math.log(z)), p.top + p.height + 12, INK.dim, 'center', SMALL);
              label(ctx, 'redshift: farther and longer ago →', p.left + p.width / 2, hh - 9, INK.dim, 'center', SMALL);
              // The supernovae have no absolute level of their own: slide them to where your curve fits best.
              ctx.save();
              ctx.beginPath();
              ctx.rect(p.left, p.top, p.width, p.height);
              ctx.clip();
              UNION3_Z.forEach((z, i) => {
                const y = UNION3_MU[i] - sn.offset - base.data[i];
                const x = p.x(Math.log(z));
                line(ctx, x, p.y(y - ERRORS[i]), x, p.y(y + ERRORS[i]), INK.data, 1.5);
                disc(ctx, x, p.y(y), 3.8, INK.data);
              });
              polyline(ctx, ZS.map((z, i) => [p.x(Math.log(z)), p.y(clamp(model[i] - base.curve[i], -3, 3))]), INK.mover, 2.8);
              ctx.restore();
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>your universe</Key>
          <Key colour={INK.old} dashed>coasting: no pull, no push</Key>
          <Key colour={INK.data} dot>2,087 supernovae in 22 groups</Key>
        </Legend>
        <OptionGroup aria-label="Universe" value={preset} onValueChange={(v) => setU(PRESETS.find((p) => p.value === v)?.u ?? own)} options={[...PRESETS.map(({ value, label: l }) => ({ value: value as string, label: l })), { value: 'own', label: 'Your own' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Matter" value={u.matter} min={0} max={2.5} step={0.005} displayValue={fmt(u.matter, 3)} onValueChange={set('matter')} />
          <LabeledSlider label="Dark energy" value={u.dark} min={-0.5} max={2} step={0.005} displayValue={fmt(u.dark, 3)} onValueChange={set('dark')} />
          <LabeledSlider label="Dark energy’s pressure over density, w" value={u.w0} min={-2} max={0} step={0.01} displayValue={fmt(u.w0, 2)} onValueChange={set('w0')} />
          <LabeledSlider label="Hubble constant today" value={u.h0} min={50} max={90} step={0.1} displayValue={`${fmt(u.h0, 1)} km/s/Mpc`} onValueChange={set('h0')} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={h.beginning === 'bang' ? `${fmt(age, 1)} bn years` : 'no bang'} label="age" />
          <DemoStat value={fmt(sn.chi2, 0)} label="misfit: about 20 is good" alarming={!fits} />
          <DemoStat value={shape} label="space" />
        </div>
        <Callout>
          {h.beginning !== 'bang' ? (
            <>This universe never was a point. It shrank from a large size, turned round and has been growing since. The microwave background, light from a hot dense time when everything was 1,100 times closer, rules it out.</>
          ) : h.ending === 'crunch' ? (
            <>Too much {u.dark < 0 ? 'pull' : 'matter'}. The expansion stops and turns back, and everything ends in a crunch in {fmt(h.left * T, 0)} billion years.{fits ? '' : ' The supernovae disagree: they are fainter than this.'}</>
          ) : h.ending === 'rip' ? (
            <>With w below −1, dark energy grows denser as space expands, and in {fmt(h.left * T, 0)} billion years it tears galaxies, planets and atoms apart.{fits ? '' : ' The supernovae do not support it.'}</>
          ) : fits ? (
            <>
              The curve goes through the supernovae. They are fainter than in a coasting universe, so they are farther away than expected: the expansion has been speeding up. {Math.abs(total - 1) > 0.02 ? 'Supernovae alone allow a range of mixtures; the microwave background says that matter and dark energy add up to 1 within about half a per cent.' : 'This universe will expand for ever.'}
            </>
          ) : u.dark <= 0 && u.matter > 0.1 ? (
            <>Nothing pushes here, so the expansion has been slowing down, and supernovae should look brighter than the real ones do. This was the shock of 1998. Add dark energy.</>
          ) : (
            <>Your curve misses the supernovae: they look {bright ? 'fainter' : 'brighter'} than this universe would make them. Try {help}.</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Supernovae: Union3, D. Rubin and colleagues, 2023, MIT licence. Densities are shares of the critical density. The misfit is χ² with the full covariance, and the unknown true brightness of the supernovae is fitted afresh for each universe.</p>
      </DemoControls>
    </DemoFrame>
  );
}
