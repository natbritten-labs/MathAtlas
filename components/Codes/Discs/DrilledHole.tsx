'use client';

import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { BAND, MM_PER_FRAME, burstFate, chordUnderHole, framesPerTurn } from '@/lib/codes/interleave';
import { makeRng } from '@/lib/codes/random';
import { TUNE_RATE, tuneSample } from '@/lib/codes/tune';
import { Board, Key, PixelSvg, linear } from '../shared/Kit';
import { INK } from '../shared/palette';

const SECONDS = 4;
/** Track spacing on a compact disc, in millimetres. */
const PITCH = 0.0016;

/** A hole through a compact disc: which turns of the track survive it, and how it sounds. */
export function DrilledHole() {
  const board = useRef<HTMLDivElement>(null);
  const [tenths, setTenths] = useState(20);
  const [centre, setCentre] = useState(40);
  const [near, setNear] = useState(0);
  const sound = useSound(board);
  const radius = tenths / 20;
  const r = centre + (near / 100) * radius;
  const chord = chordUnderHole(r, centre, radius);
  const frames = Math.round(chord / MM_PER_FRAME);
  const slow = useDeferredValue(frames);
  const fate = useMemo(() => burstFate(Math.min(slow, 90), makeRng(5)), [slow]);
  const bridged = fate.state.filter((s) => s === 'bridged').length;
  const muted = fate.state.filter((s) => s === 'muted').length;
  const turn = Math.round(6 * framesPerTurn(r));
  const turns = Math.round((2 * radius) / PITCH);
  const verdict = muted ? INK.hit : bridged ? INK.check : INK.fixed;

  const listen = () => {
    const out = Array.from({ length: SECONDS * TUNE_RATE }, (_, i) => tuneSample(i));
    const clean = [...out];
    // The hole comes round once in every turn of the disc and does the same harm each time.
    for (let at = turn >> 1; at < out.length; at += turn) {
      fate.state.forEach((s, k) => {
        const i = at + k - fate.lead;
        if (i < 1 || i >= out.length - 1 || s === 'read') return;
        out[i] = s === 'bridged' ? (clean[i - 1] + clean[i + 1]) / 2 : 0;
      });
    }
    sound.play((ctx, dest) => playSamples(ctx, dest, out.map((v) => v / 24000), TUNE_RATE, { onEnded: sound.ended }));
  };

  return (
    <DemoFrame>
      <Board boardRef={board}>
        <PixelSvg height={(w) => (w < 520 ? w + 30 : 330)} label={`A disc with a hole ${(tenths / 10).toFixed(1)} millimetres across, ${centre} millimetres from the middle.`}>
          {(w, h) => {
            const wide = w >= 520;
            const size = wide ? h : Math.min(w * 0.62, h * 0.62);
            const cx = wide ? size / 2 : w / 2;
            const cy = size / 2;
            const s = (size / 2 - 4) / 60;
            // Close-up panel, six millimetres on each side of the hole's centre.
            const px0 = wide ? size + 24 : 0;
            const pw = w - px0;
            const py0 = wide ? 26 : size + 26;
            const ph = h - py0 - 8;
            const zx = linear(-7, 7, px0, px0 + pw);
            const k = zx(1) - zx(0);
            const mid = py0 + ph / 2;
            const lines = Array.from({ length: 13 }, (_, i) => -3 + i * 0.5);
            return (
              <>
                <circle cx={cx} cy={cy} r={60 * s} fill="rgba(148,163,184,0.25)" stroke={INK.axis} />
                <circle cx={cx} cy={cy} r={BAND.outer * s} fill="none" stroke={INK.data} opacity={0.5} />
                <circle cx={cx} cy={cy} r={BAND.inner * s} fill="none" stroke={INK.data} opacity={0.5} />
                <circle cx={cx} cy={cy} r={r * s} fill="none" stroke={INK.picked} strokeWidth={1.5} />
                <circle cx={cx} cy={cy} r={7.5 * s} fill={INK.background} stroke={INK.axis} />
                <circle cx={cx + centre * s} cy={cy} r={Math.max(2, radius * s)} fill={INK.background} stroke={INK.hit} strokeWidth={1.5} />
                <text x={px0 + 4} y={py0 - 8} fontSize={12} fill={INK.dim}>the hole close up, with some of the turns</text>
                <clipPath id="hole-close-up"><rect x={px0} y={py0} width={pw} height={ph} /></clipPath>
                <g clipPath="url(#hole-close-up)">
                  <rect x={px0} y={py0} width={pw} height={ph} fill="rgba(148,163,184,0.14)" />
                  {lines.map((d) => <path key={d} d={`M${px0},${mid - d * k}H${px0 + pw}`} stroke={INK.data} opacity={0.4} />)}
                  <circle cx={zx(0)} cy={mid} r={radius * k} fill={INK.background} stroke={INK.hit} strokeWidth={2} />
                  <path d={`M${px0},${mid - (r - centre) * k}H${px0 + pw}`} stroke={INK.picked} strokeWidth={2} />
                  {chord > 0 && <path d={`M${zx(-chord / 2)},${mid - (r - centre) * k}H${zx(chord / 2)}`} stroke={verdict} strokeWidth={6} />}
                </g>
                <text x={px0 + 8} y={h - 16} fontSize={12} fill={INK.text}>5 mm</text>
                <path d={`M${px0 + 44},${h - 20}h${5 * k}`} stroke={INK.text} strokeWidth={2} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.picked, 'the turn you are looking at'], [INK.fixed, 'gap repaired exactly'], [INK.check, 'gap bridged by averaging'], [INK.hit, 'gap silenced']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Width of the hole" value={tenths} displayValue={`${(tenths / 10).toFixed(1)} mm`} min={2} max={100} onValueChange={setTenths} />
          <LabeledSlider label="Its distance from the middle of the disc" value={centre} displayValue={`${centre} mm`} min={30} max={52} onValueChange={setCentre} />
          <LabeledSlider label="Turn of the track: from the hole’s inner edge to its outer edge" value={near} displayValue={near === 0 ? 'through the middle' : `${Math.abs(near)}% ${near < 0 ? 'inwards' : 'outwards'}`} min={-100} max={100} step={5} onValueChange={setNear} />
        </div>
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={listen} onStop={sound.stop} playLabel={`Play ${SECONDS} seconds of this turn`} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${chord.toFixed(1)} mm`} label={`of this turn is missing: ${frames} frames`} tone="rose" />
          <DemoStat value={turns.toLocaleString('en-US')} label="turns of the track cut" />
          <DemoStat value={bridged} label="samples bridged each turn" tone="amber" />
          <DemoStat value={muted} label="samples silenced each turn" tone="rose" />
        </div>
        <DemoCallout tone={muted ? 'rose' : bridged ? 'amber' : 'emerald'}>
          {frames === 0
            ? 'This turn only grazes the hole and loses nothing.'
            : muted
              ? `This turn loses ${chord.toFixed(1)} mm at every rotation. That is more than averaging can hide, and you would hear it drop out about ${(TUNE_RATE / turn).toFixed(0)} times a second.`
              : bridged
                ? 'The gap is too long to repair exactly, but every lost sample has good neighbours, so the player draws a line between them.'
                : `Every turn is cut, ${turns.toLocaleString('en-US')} of them, and on this one all the music is recovered bit for bit. Between two visits to the hole there are ${Math.round(framesPerTurn(r)).toLocaleString('en-US')} frames of undamaged track, far more than the shuffling needs.`}
        </DemoCallout>
        <DemoNote>The hole is run through the compact disc’s own code. A real player has another difficulty: its laser must keep following the track across the gap, and it may lose its place in a hole that the code could have coped with.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
