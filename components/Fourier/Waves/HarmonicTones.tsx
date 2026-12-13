'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, makeFrame, svgPoint } from '@/components/Fourier/shared/plot';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { pluckedAmplitude, powerShares, synthesizeTone, toneAt, toneRecipe, type Partial, type ToneId } from '@/lib/fourier/waves';

/**
 * A tone as a recipe of partials. Pick an idealised instrument or drag the bars to make your own;
 * the waveform is the sum of the partials and the button plays it.
 */

const TONES: { value: ToneId; label: string }[] = (['sine', 'flute', 'clarinet', 'bowed', 'plucked', 'bell'] as ToneId[]).map((id) => ({
  value: id,
  label: toneRecipe(id).label,
}));

const W = 600;
const SPEC_H = 200;
const WAVE_H = 186;

export function HarmonicTones() {
  const [tone, setTone] = useState<ToneId>('clarinet');
  const [partials, setPartials] = useState<Partial[]>(() => toneRecipe('clarinet').partials);
  const [edited, setEdited] = useState(false);
  const [f0, setF0] = useState(220);
  const [pluck, setPluck] = useState(0.2);
  const ref = useRef<HTMLDivElement>(null);
  const specRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const sound = useSound(ref);

  const choose = (id: ToneId) => {
    setTone(id);
    setEdited(false);
    setPartials(toneRecipe(id).partials);
    if (id === 'plucked') setPluck(0.2);
    sound.stop();
  };

  const setPluckAt = (p: number) => {
    setPluck(p);
    setEdited(false);
    setPartials(toneRecipe('plucked').partials.map((q) => ({ ...q, amp: Math.abs(pluckedAmplitude(q.ratio, p)) })));
  };

  const maxRatio = Math.max(...partials.map((p) => p.ratio), 1);
  const spec = makeFrame(W, SPEC_H, [0, Math.ceil(maxRatio) + 0.8], [0, 1.05], { left: 36, top: 30, bottom: 34 });
  // Bars are drawn relative to the loudest partial; once every bar is at zero, edits start again on a scale of 1.
  const loudest = Math.max(0, ...partials.map((p) => Math.abs(p.amp)));
  const ampMax = loudest > 1e-6 ? loudest : 1;

  // Drag on the spectrum to set the nearest partial's height.
  const edit = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = specRef.current;
    if (!svg) return;
    const [px, py] = svgPoint(e, svg);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return;
    const r = spec.invertX(px);
    const h = Math.min(1, Math.max(0, spec.invertY(py)));
    let best = -1;
    let bestD = Infinity;
    partials.forEach((p, i) => {
      const d = Math.abs(p.ratio - r);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best < 0 || bestD > 0.5) return;
    setEdited(true);
    setPartials((ps) => ps.map((p, i) => (i === best ? { ...p, amp: h * ampMax } : p)));
  };

  // The waveform over four periods of the fundamental, held steady (no decay) to show its shape.
  const periods = 4;
  const span = (periods / f0) * 1000;
  const wave = useMemo(() => {
    let peak = 0;
    for (let i = 0; i <= 800; i++) peak = Math.max(peak, Math.abs(toneAt(partials, f0, (span * i) / 800 / 1000, false)));
    return { peak: Math.max(peak, 1e-9) };
  }, [partials, f0, span]);
  const waveFrame = makeFrame(W, WAVE_H, [0, span], [-1.1, 1.1], { left: 36, top: 26, bottom: 34 });

  const shares = powerShares(partials);
  const fundamentalShare = partials.reduce((s, p, i) => s + (p.ratio === 1 ? shares[i] : 0), 0);
  const silent = partials.every((p) => p.amp === 0);
  const harmonic = partials.every((p) => Number.isInteger(p.ratio));
  const evenPower = partials.reduce((s, p, i) => s + (Number.isInteger(p.ratio) && p.ratio % 2 === 0 ? shares[i] : 0), 0);

  let message: string;
  if (silent) message = 'Every partial is at zero: there is nothing to hear. Drag a bar up to add one.';
  else if (!harmonic)
    message =
      'A bell’s partials are not whole-number multiples of one frequency, so its waveform never repeats exactly. The pitch people hear, the strike note, is usually about an octave below the nominal (the partial at 2): the ear builds it from the upper partials rather than taking it from any one of them.';
  else if (fundamentalShare > 0.999) message = 'A pure sine: all the power is in one frequency. It sounds plain and flute-like because there is nothing else in it.';
  else
    message = `${Math.round(fundamentalShare * 100)}% of the power is in the fundamental and the rest in the overtones, which is what tells a clarinet from a violin playing the same note. ${
      evenPower < 0.001 ? 'There are no even harmonics, so the wave has the half-period symmetry of a square wave and sounds hollow. ' : ''
    }${edited ? 'This is your own recipe: the pitch you hear stays at the fundamental, whatever the shape.' : ''}`;

  const play = () =>
    sound.play((ctx, out) => {
      const rate = ctx.sampleRate || 44100;
      const samples = synthesizeTone(partials, f0, rate, tone === 'plucked' || tone === 'bell' ? 2.5 : 1.5);
      return playSamples(ctx, out, samples, rate, { onEnded: sound.ended });
    });

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-4">
        <svg viewBox={`0 0 ${W} ${WAVE_H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The waveform of the tone over four periods of its fundamental">
          <Axes frame={waveFrame} yTicks={[-1, 0, 1]} />
          <text x={waveFrame.right} y={waveFrame.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            milliseconds
          </text>
          <path d={functionPath((ms) => toneAt(partials, f0, ms / 1000, false) / wave.peak, waveFrame, 800)} fill="none" stroke={INK.signal} strokeWidth={2} />
          <text x={W - 12} y={18} fontSize={11} fill={INK.signal} textAnchor="end">
            waveform (scaled to fit)
          </text>
        </svg>
        <svg
          ref={specRef}
          viewBox={`0 0 ${W} ${SPEC_H}`}
          width="100%"
          className="block touch-none select-none rounded"
          style={{ background: INK.background, cursor: 'ns-resize' }}
          role="img"
          aria-label="The partials of the tone as bars; drag a bar to change it"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            edit(e);
          }}
          onPointerMove={(e) => dragging.current && edit(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
        >
          <Axes frame={spec} yTicks={[0, 0.5, 1]} xTicks={Array.from({ length: Math.ceil(maxRatio) }, (_, i) => i + 1)} />
          <text x={spec.right} y={spec.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            × fundamental
          </text>
          {partials.map((p, i) => {
            const h = Math.abs(p.amp) / ampMax;
            return (
              <g key={i}>
                <rect x={spec.x(p.ratio) - 9} y={spec.y(h)} width={18} height={Math.max(0, spec.y(0) - spec.y(h))} fill={edited ? INK.highlight : INK.spectrum} fillOpacity={0.85} rx={2} />
                {p.ratio * f0 < 20000 && h > 0.04 && (
                  <text x={spec.x(p.ratio)} y={spec.y(h) - 4} fontSize={9} fill={INK.dim} textAnchor="middle">
                    {Math.round(p.ratio * f0)}
                  </text>
                )}
              </g>
            );
          })}
          <text x={W - 12} y={18} fontSize={11} fill={INK.spectrum} textAnchor="end">
            partials (Hz above each bar): drag to edit
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${f0} Hz`} label="fundamental" />
          <DemoStat value={`${Math.round(fundamentalShare * 100)}%`} label="power in the fundamental" />
          <DemoStat value={partials.filter((p) => p.amp > 1e-6).length} label="partials sounding" />
        </div>
        <DemoCallout tone={edited ? 'amber' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Tone" options={TONES} value={tone} onValueChange={choose} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="fundamental frequency" value={f0} min={110} max={440} onValueChange={setF0} displayValue={`${f0} Hz`} />
          {tone === 'plucked' && <LabeledSlider label="pluck position, fraction of the string" value={pluck} min={0.05} max={0.5} step={0.01} onValueChange={setPluckAt} displayValue={fmt(pluck, 2)} />}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Play the tone" />
          <ActionButton onClick={() => choose(tone)} disabled={!edited}>
            Reset the recipe
          </ActionButton>
        </div>
        <DemoNote>{toneRecipe(tone).model} These are idealised models from physics, not recordings of real instruments, whose spectra change from note to note and over the length of each note.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
