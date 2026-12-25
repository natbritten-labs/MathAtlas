'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { makeMetric, type Metric } from '@/lib/relativity/geometry';
import { demanded } from '@/lib/relativity/matter';
import { SPACETIMES, type SpacetimePreset } from '@/lib/relativity/presets';
import { Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, makePlot, polyline, sci, SMALL, Stage } from '../shared/kit';

const GREEK: Record<string, string> = { theta: 'θ', phi: 'φ', l: 'ℓ' };
const name = (c: string) => GREEK[c] ?? c;
const COLOURS = [INK.mover, INK.home, INK.exact];
const values = (p: SpacetimePreset) => Object.fromEntries(Object.entries(p.params).map(([k, v]) => [k, v.value]));

/** Write down any spacetime and read off the matter it would take. */
export function MetricInMatterOutDemo() {
  const [id, setId] = useState('wormhole');
  const preset = SPACETIMES.find((p) => p.id === id)!;
  const [text, setText] = useState<Record<string, string>>({ ...preset.g });
  const [params, setParams] = useState<Record<string, number>>(() => values(preset));
  const [probe, setProbe] = useState(preset.at[preset.probe.index]);
  const choose = (next: string) => {
    const p = SPACETIMES.find((q) => q.id === next)!;
    setId(next);
    setText({ ...p.g });
    setParams(values(p));
    setProbe(p.at[p.probe.index]);
  };
  const { metric, errors } = useMemo(() => {
    const errs: Record<string, string> = {};
    for (const [k, v] of Object.entries(text)) {
      try {
        makeMetric(preset.coords, { [k]: v }, params);
      } catch (e) {
        errs[k] = e instanceof Error ? e.message : 'This cannot be read.';
      }
    }
    return { metric: Object.keys(errs).length ? null : makeMetric(preset.coords, text, params), errors: errs };
  }, [text, params, preset]);
  const where = (m: Metric, v: number) => demanded(m, preset.at.map((x, i) => (i === preset.probe.index ? v : x)));
  const { index, min, max, step } = preset.probe;
  const curve = useMemo(
    () => (metric ? Array.from({ length: 141 }, (_, i) => {
      const x = min + ((max - min) * i) / 140;
      return { x, d: demanded(metric, preset.at.map((q, k) => (k === index ? x : q))) };
    }) : []),
    [metric, min, max, index, preset],
  );
  const here = metric ? where(metric, probe) : null;
  const good = curve.filter((c) => c.d);
  // The size of the picture: the 95th centile, so that one steep end does not flatten the rest.
  const all = good.flatMap((c) => [c.d!.density, ...c.d!.pressure].map(Math.abs)).sort((a, b) => a - b);
  const top = all.length ? all[Math.floor(0.95 * (all.length - 1))] : 0;
  const empty = !all.length || all[all.length - 1] < 1e-9;
  const scale = empty ? 1 : Math.max(top, 1e-9) * 1.2;
  const nothing = here && Math.max(Math.abs(here.density), ...here.pressure.map(Math.abs), ...here.flow.map(Math.abs)) < 1e-9;
  const bad = here && here.light < -1e-9;
  const badShare = good.length ? good.filter((c) => c.d!.light < -1e-9).length / good.length : 0;
  const coord = name(preset.coords[index]);
  const same = Object.entries(preset.g).every(([k, v]) => text[k] === v);
  const show = (v: number) => (Math.abs(v) < 1e-9 ? '0' : Math.abs(v) >= 0.01 ? fmt(v, 3) : sci(v));

  return (
    <DemoFrame>
      <Stage<true>
        label="Energy density and pressures the metric needs, along one coordinate. Drag to choose the place."
        height={(w) => clamp(w * 0.5, 280, 400)}
        draw={(ctx, w, h) => {
          const p = makePlot(w, h, [min, max], [-scale, scale], { left: 14, right: 14, top: 44, bottom: 40 });
          label(ctx, 'needed at each place', 8, 13, INK.dim, 'left', SMALL);
          label(ctx, 'positive ↑   negative ↓', 8, 28, INK.dim, 'left', SMALL);
          ctx.fillStyle = 'rgba(251,113,133,0.14)';
          for (let i = 0, from = -1; i <= curve.length; i++) {
            const on = i < curve.length && !!curve[i].d && curve[i].d!.light < -1e-9;
            if (on && from < 0) from = i;
            if (!on && from >= 0) {
              ctx.fillRect(p.x(curve[from].x), p.top, p.x(curve[i - 1].x) - p.x(curve[from].x), p.height);
              from = -1;
            }
          }
          line(ctx, p.left, p.y(0), p.left + p.width, p.y(0), INK.axis);
          for (let i = 0; i <= 4; i++) {
            const x = min + ((max - min) * i) / 4;
            line(ctx, p.x(x), p.top, p.x(x), p.top + p.height, INK.grid);
            label(ctx, fmt(x, 1), clamp(p.x(x), 20, w - 20), p.top + p.height + 12, INK.dim, 'center', SMALL);
          }
          label(ctx, `${coord} →`, p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
          if (empty) {
            label(ctx, good.length ? 'nothing at all: a vacuum' : 'no metric to test here', w / 2, p.y(0) - 18, INK.text, 'center');
          } else {
            ctx.save();
            ctx.beginPath();
            ctx.rect(p.left, p.top, p.width, p.height);
            ctx.clip();
            const plot = (f: (d: NonNullable<ReturnType<typeof demanded>>) => number, colour: string, width: number, dash: number[] = []) => {
              let part: [number, number][] = [];
              for (const c of curve) {
                if (c.d) part.push([p.x(c.x), p.y(clamp(f(c.d), -3 * scale, 3 * scale))]);
                else {
                  polyline(ctx, part, colour, width, dash);
                  part = [];
                }
              }
              polyline(ctx, part, colour, width, dash);
            };
            // Drawn in steps of width and dash, so that equal pressures still show.
            plot((d) => d.pressure[0], COLOURS[0], 4.5);
            plot((d) => d.pressure[1], COLOURS[1], 2.6);
            plot((d) => d.pressure[2], COLOURS[2], 2.2, [3, 7]);
            plot((d) => d.density, INK.mass, 3);
            ctx.restore();
          }
          line(ctx, p.x(probe), p.top, p.x(probe), p.top + p.height, INK.event, 1.3, [3, 4]);
          if (here) disc(ctx, p.x(probe), p.y(clamp(here.density, -scale, scale)), 6, INK.mass);
        }}
        pointer={{
          start: (x, _, w) => (setProbe(clamp(min + ((x - 14) / (w - 28)) * (max - min), min, max)), true),
          move: (x, _, __, w) => setProbe(clamp(min + ((x - 14) / (w - 28)) * (max - min), min, max)),
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.mass}>energy density</Key>
          {preset.coords.slice(1).map((c, i) => (
            <Key key={c} colour={COLOURS[i]} dashed={i === 2}>pressure along {name(c)}</Key>
          ))}
          <Key colour="rgba(251,113,133,0.5)" dot>no known matter does this</Key>
        </Legend>
        <OptionGroup aria-label="Spacetime" value={id} onValueChange={choose} options={SPACETIMES.map((p) => ({ value: p.id, label: p.name }))} />
        <p className="text-sm text-muted-foreground">{preset.about}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.keys(text).map((k) => {
            const [a, b] = k.split(',').map(name);
            return (
              <label key={k} className="block text-sm">
                <span className="text-foreground">
                  g<sub>{a}{b}</sub>
                </span>
                <input
                  type="text"
                  value={text[k]}
                  maxLength={200}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  aria-invalid={!!errors[k]}
                  onChange={(e) => setText({ ...text, [k]: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-module sm:text-sm"
                />
                {errors[k] && <span className="mt-1 block text-xs text-red-300">{errors[k]}</span>}
              </label>
            );
          })}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label={`Place: ${coord}`} value={probe} min={min} max={max} step={step} displayValue={fmt(probe, 2)} onValueChange={setProbe} />
          {Object.entries(preset.params).map(([k, v]) => (
            <LabeledSlider key={k} label={k} value={params[k] ?? v.value} min={v.min} max={v.max} step={v.step} displayValue={fmt(params[k] ?? v.value, v.step < 0.01 ? 3 : 2)} onValueChange={(q) => setParams({ ...params, [k]: q })} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { choose('schwarzschild'); setText({ ...SPACETIMES[0].g, 't,t': '-(1 - 2*M/r + 0.8/r^2)', 'r,r': '1/(1 - 2*M/r + 0.8/r^2)' }); }}>Star with an extra 0.8/r²</ActionButton>
          {!same && <ActionButton onClick={() => setText({ ...preset.g })}>Undo my edits</ActionButton>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={here ? withMath(show(here.density)) : '—'} label="energy density at your place" alarming={!!here && here.density < -1e-9} />
          <DemoStat value={!here ? '—' : nothing ? 'vacuum' : bad ? 'none known' : 'ordinary'} label="kind of matter" alarming={!!bad} />
        </div>
        <Callout>
          {!metric ? (
            <>One of the formulas cannot be read yet.</>
          ) : !here ? (
            <>At this place the formulas do not describe a spacetime with one time and three directions of space. Try another place.</>
          ) : nothing ? (
            <>All ten equations give zero here{empty ? ', and everywhere else on the line' : ''}. This spacetime needs no matter at all{id === 'schwarzschild' && same ? '. Now spoil it: change a number in one of the formulas and see what you would have to pay' : ''}.</>
          ) : bad ? (
            <>
              {id === 'warp' && same ? 'The warp drive ' : id === 'wormhole' && same ? 'The wormhole ' : 'This spacetime '}
              needs energy so negative that even a ray of light would meet less than nothing, on {fmt(100 * badShare, 0)}% of this line. No ordinary matter does that. Quantum effects can, in tiny amounts.
            </>
          ) : id === 'schwarzschild' && !same ? (
            <>Your change costs matter, with energy density {show(here.density)} here. {Math.abs(here.pressure[0] + here.density) < 1e-6 * Math.abs(here.density) && Math.abs(here.pressure[1] - here.density) < 1e-6 * Math.abs(here.density) ? 'Pull along r, equal push across it: that is exactly the pattern of an electric field. You have found the charged black hole.' : 'Try to find a change that costs nothing.'}</>
          ) : (
            <>
              Energy density {show(here.density)}, pressures {show(here.pressure[0])}, {show(here.pressure[1])} and {show(here.pressure[2])}.{' '}
              {here.pressure.every((q) => Math.abs(q + here.density) < 1e-6 * Math.abs(here.density)) ? 'Pressure equal to minus the density: that is vacuum energy, or a cosmological constant.' : here.pressure.every((q) => Math.abs(q) < 0.01 * here.density) ? 'No pressure to speak of: ordinary cold matter.' : 'Matter could do this.'}
            </>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
