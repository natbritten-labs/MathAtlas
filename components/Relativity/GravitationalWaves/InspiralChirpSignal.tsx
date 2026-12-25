'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { loadDetector, matchedFilter, type Detector } from '@/lib/relativity/waves';
import { Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, makePlot, polyline, SMALL, Stage } from '../shared/kit';

/** Samples a second in the recording, and the stretch of samples in which a merger is looked for. */
const RATE = 2048;
const WINDOW = [2662, 3482] as const;
/** The loudest sample at each site, from which time is counted. */
const LOUDEST = { hanford: 3113, livingston: 3109 };
/** How much the expansion of the universe has stretched this wave, 1 + z. */
const STRETCH = 1.09;
const FROM = -0.26;
const TO = 0.05;
type Site = 'hanford' | 'livingston';
type Detectors = Record<Site, Detector>;

/** Play a stretch of whitened strain, raised in pitch so that small speakers can carry it. */
function play(context: { current: AudioContext | null }, data: Float64Array, centre: number) {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  context.current ??= new Ctx();
  const ctx = context.current;
  void ctx.resume();
  const [from, to] = [Math.max(0, centre - RATE), Math.min(data.length - 1, centre + Math.round(0.3 * RATE))];
  const up = 2;
  const buffer = ctx.createBuffer(1, Math.ceil(((to - from) / RATE / up) * ctx.sampleRate), ctx.sampleRate);
  const out = buffer.getChannelData(0);
  for (let i = 0; i < out.length; i++) {
    const x = from + (i / ctx.sampleRate) * up * RATE;
    const k = Math.min(to - 1, Math.floor(x));
    out[i] = Math.tanh((data[k] + (x - k) * (data[k + 1] - data[k])) / 7) * 0.7;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();
}

/** Find two black holes in the real data of 14 January 2025. The recording is fetched on its own. */
export function InspiralChirpSignal() {
  const [detectors, setDetectors] = useState<Detectors | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let gone = false;
    import('@/lib/relativity/data/gw250114')
      .then((d) => {
        if (!gone) setDetectors({ hanford: loadDetector('Hanford', d.GW_H1, d.GW_H1_ASD, d.GW_SCALE), livingston: loadDetector('Livingston', d.GW_L1, d.GW_L1_ASD, d.GW_SCALE) });
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
  }, []);
  if (detectors) return <Search detectors={detectors} />;
  return (
    <DemoFrame>
      <Stage label="Waiting for the recording" height={(w) => clamp(w * 0.55, 330, 440)} draw={(ctx, w, h) => label(ctx, failed ? 'The recording did not load. Reload the page to try again.' : 'loading the recording…', w / 2, h / 2, INK.text, 'center', SMALL)} />
    </DemoFrame>
  );
}

function Search({ detectors }: { detectors: Detectors }) {
  const [mass, setMass] = useState(46);
  const [ratio, setRatio] = useState(0.9);
  const [site, setSite] = useState<Site>('livingston');
  const [tries, setTries] = useState<{ m: number; snr: number }[]>([]);
  const audio = useRef<AudioContext | null>(null);
  const fit = useMemo(() => {
    const m1 = mass / (1 + ratio);
    const run = (d: Detector) => matchedFilter(d, m1, mass - m1, 400, RATE, WINDOW);
    const h = run(detectors.hanford);
    const l = run(detectors.livingston);
    return { hanford: h, livingston: l, snr: Math.hypot(h.snr, l.snr) };
  }, [detectors, mass, ratio]);
  const d = detectors[site];
  const m = fit[site];
  const zero = LOUDEST[site];
  const change = (v: number) => {
    setTries((q) => [...q.filter((p) => Math.abs(p.m - mass) > 0.4), { m: mass, snr: fit.snr }].slice(-60));
    setMass(v);
  };
  const m1 = mass / (1 + ratio);
  const good = fit.snr > 76.5;
  // Of the small steps to hand, the one that helps most.
  const hint = useMemo(() => {
    const at = (M: number, q: number) => {
      const a = M / (1 + q);
      return Math.hypot(...[detectors.hanford, detectors.livingston].map((x) => matchedFilter(x, a, M - a, 400, RATE, WINDOW).snr));
    };
    if (fit.snr <= 70 || fit.snr > 76.5) return '';
    return ([['a little heavier', at(mass + 1, ratio)], ['a little lighter', at(mass - 1, ratio)], ['a more equal pair', at(mass, Math.min(1, ratio + 0.05))]] as const).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  }, [detectors, fit.snr, mass, ratio]);

  return (
    <DemoFrame>
      <Stage
        label={`Strain recorded at ${d.name} with your chirp drawn over it, and what is left after subtracting it`}
        height={(w) => clamp(w * 0.55, 330, 440)}
        draw={(ctx, w, h) => {
          const X = (t: number) => ((t - FROM) / (TO - FROM)) * w;
          const row = h * 0.64;
          const k = (row - 34) / 2 / 14;
          const y1 = 22 + (row - 22) / 2;
          const y2 = row + (h - 24 - row) / 2 + 6;
          const from = Math.floor(zero + FROM * RATE);
          const to = Math.ceil(zero + TO * RATE);
          const trace = (f: (i: number) => number, y: number) => {
            const pts: [number, number][] = [];
            for (let i = from; i <= to; i++) pts.push([X((i - zero) / RATE), y - k * clamp(f(i), -15, 15)]);
            return pts;
          };
          line(ctx, 0, y1, w, y1, INK.grid);
          line(ctx, 0, y2, w, y2, INK.grid);
          for (let t = -0.25; t < TO; t += 0.05) {
            line(ctx, X(t), 20, X(t), h - 22, INK.grid);
            if (Math.round(t * 100) % 10 === 0) label(ctx, `${t > -0.001 ? '0' : fmt(t, 1)} s`, X(t), h - 10, INK.dim, 'center', SMALL);
          }
          polyline(ctx, trace((i) => d.data[i], y1), INK.data, 1.7);
          polyline(ctx, trace((i) => m.template[i], y1), INK.light, 2);
          polyline(ctx, trace((i) => d.data[i] - m.template[i], y2), INK.old, 1.3);
          label(ctx, `${d.name}, 14 January 2025`, 8, 13, INK.data, 'left', SMALL);
          label(ctx, 'left over after taking your chirp away', 8, row + 4, INK.old, 'left', SMALL);
        }}
      />
      <Stage
        label="Agreement found for each total mass tried"
        height={() => 180}
        draw={(ctx, w, h) => {
          const p = makePlot(w, h, [20, 130], [0, 90], { left: 34, right: 12, top: 28, bottom: 38 });
          label(ctx, 'agreement, in both detectors together', 8, 13, INK.dim, 'left', SMALL);
          for (const v of [0, 40, 80]) {
            line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
            label(ctx, String(v), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
          }
          for (const v of [20, 40, 60, 80, 100, 120]) label(ctx, String(v), p.x(v), p.y(0) + 12, INK.dim, 'center', SMALL);
          label(ctx, 'total mass tried, in Suns', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
          for (const q of tries) disc(ctx, p.x(q.m), p.y(q.snr), 3.5, INK.lightSoft);
          disc(ctx, p.x(mass), p.y(fit.snr), 6.5, INK.light);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.data}>real data, evened out for noise</Key>
          <Key colour={INK.light}>your chirp</Key>
          <Key colour={INK.old}>left over</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Total mass" value={mass} min={20} max={130} step={0.5} displayValue={`${fmt(mass, 1)} Suns`} onValueChange={change} />
          <LabeledSlider label="Lighter one, as a share of the heavier" value={ratio} min={0.25} max={1} step={0.01} displayValue={fmt(ratio, 2)} onValueChange={setRatio} />
        </div>
        <OptionGroup aria-label="Detector" value={site} onValueChange={setSite} options={[{ value: 'livingston', label: 'Livingston, Louisiana' }, { value: 'hanford', label: 'Hanford, Washington' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => play(audio, d.data, m.peak)}>Listen to the data</ActionButton>
          <ActionButton onClick={() => play(audio, m.template, m.peak)}>Listen to your chirp</ActionButton>
          <ActionButton onClick={() => setTries([])}>Clear my tries</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(fit.snr, 1)} label="agreement: signal over noise" />
          <DemoStat value={`${fmt(m1, 0)} and ${fmt(mass - m1, 0)}`} label="masses as they arrive, in Suns" />
        </div>
        <Callout>
          {good ? (
            <>Found, and what is left over looks like plain noise. The expansion of the universe has stretched the wave, which makes the holes seem {fmt(STRETCH, 2)} times too heavy: yours were really {fmt(m1 / STRETCH, 0)} and {fmt((mass - m1) / STRETCH, 0)} Suns. {ratio < 0.75 ? 'The published answer is 34 and 32, some 1.3 thousand million light years away. Unequal pairs fit nearly as well here, so the share is much less certain than the total.' : 'The published answer is 34 and 32, some 1.3 thousand million light years away.'}</>
          ) : fit.snr > 70 ? (
            <>Very close. The beginning or the end still slips out of step, and the leftovers show it. Try {hint}.</>
          ) : mass < 73 ? (
            <>Too light. Your chirp climbs too high and has too many waves for the data. Heavier holes merge at a deeper pitch.</>
          ) : (
            <>Too heavy. Your chirp is over too soon and too deep. Try lighter holes.</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Data: GW250114, Gravitational Wave Open Science Center, LIGO Scientific, Virgo and KAGRA Collaborations, CC BY 4.0. The strain was divided by the noise of the detector at each pitch, so that all pitches count equally, and no filtering towards an expected shape was
          done. The chirps come from a standard formula for holes without spin (P. Ajith and colleagues, 2008), slid to the time and phase that agree best. The agreement is their signal-to-noise ratio, both detectors combined; the catalogue of the collaborations gives 78.6 and their paper about 80, with more exact waves that include spin. The sound is played an octave higher than the real one.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
