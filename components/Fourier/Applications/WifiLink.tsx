'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { colourOf, INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, makeFrame } from '@/components/Fourier/shared/plot';
import { constellation, simulateLink, type Modulation } from '@/lib/fourier/ofdm';

/**
 * A toy OFDM link of the kind inside Wi-Fi. Bits become points of a constellation, one per
 * subcarrier; an inverse FFT turns them into one burst of signal; an echo and noise spoil it; the
 * receiver's FFT splits it back into subcarriers, divides out the echo and reads the points.
 */

const N = 64;
const SYMBOLS = 16;
const W = 300;
const BAR_W = 300;
const BAR_H = 150;

export function WifiLink() {
  const [modulation, setModulation] = useState<Modulation>('16qam');
  const [echo, setEcho] = useState(6);
  const [prefix, setPrefix] = useState(16);
  const [snr, setSnr] = useState(30);
  const [equalize, setEqualize] = useState(true);

  const frame = useMemo(
    () => simulateLink({ modulation, subcarriers: N, prefix, snrDb: snr >= 40 ? Infinity : snr, echoDelay: echo, echoGain: 0.6, equalize, symbols: SYMBOLS, seed: 7 }),
    [modulation, prefix, snr, echo, equalize],
  );
  const ideal = useMemo(() => constellation(modulation), [modulation]);
  const totalBits = frame.bits.length;
  const ber = frame.bitErrors / totalBits;
  const efficiency = N / (N + prefix);

  const lim = modulation === 'qpsk' ? 1.6 : 1.5;
  const cFrame = useMemo(() => makeFrame(W, W, [-lim, lim], [-lim, lim], { left: 10, right: 10, top: 10, bottom: 10 }), [lim]);
  const gains = frame.channel.map((h) => Math.hypot(h.re, h.im));
  const bFrame = useMemo(() => makeFrame(BAR_W, BAR_H, [0, N], [0, 1.8], { left: 30, bottom: 22, top: 18 }), []);

  let message: string;
  if (echo > 0 && prefix < echo)
    message = `The echo arrives ${echo} samples late but the cyclic prefix is only ${prefix} long, so each burst spills into the next one and the subcarriers stop being independent: the points smear into clouds no equaliser can undo.`;
  else if (echo > 0 && !equalize)
    message = 'The echo multiplies each subcarrier by its own complex number, which rotates and scales its points. Without dividing that back out, the receiver reads the wrong points.';
  else if (frame.bitErrors > 0)
    message = `Noise jitters the points; ${frame.bitErrors} of ${totalBits} bits landed on the wrong side of a decision line. ${modulation === '16qam' ? 'QPSK’s points are further apart, so it survives more noise at half the bits.' : 'Raise the signal-to-noise ratio, or accept a slower rate.'}`;
  else if (echo > 0)
    message = `With a prefix at least as long as the echo, the echo just multiplies each subcarrier by one number (the bars), and dividing by it puts every point back. Each ${N}-sample burst costs ${N + prefix} samples, so ${fmt(100 * efficiency, 0)}% of air time carries data.`;
  else message = `No echo: every point arrives where it was sent. All ${totalBits} bits are delivered.`;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <figure>
          <svg viewBox={`0 0 ${W} ${W}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Received constellation: each dot is one subcarrier's point after the receiver's FFT; rings mark where points were sent">
            <line x1={cFrame.x(0)} x2={cFrame.x(0)} y1={cFrame.top} y2={cFrame.bottom} stroke={INK.axis} />
            <line x1={cFrame.left} x2={cFrame.right} y1={cFrame.y(0)} y2={cFrame.y(0)} stroke={INK.axis} />
            {frame.rx.map((z, i) => {
              const x = Math.max(-lim, Math.min(lim, z.re));
              const y = Math.max(-lim, Math.min(lim, z.im));
              return <circle key={i} cx={cFrame.x(x)} cy={cFrame.y(y)} r={1.8} fill={colourOf(i % N)} opacity={0.75} />;
            })}
            {ideal.map(({ point, bits }) => (
              <circle key={bits.join('')} cx={cFrame.x(point.re)} cy={cFrame.y(point.im)} r={6} fill="none" stroke={INK.text} strokeWidth={1.2} />
            ))}
          </svg>
          <figcaption className="mt-1 text-center text-[11px] text-muted-foreground">received points, coloured by subcarrier (rings: sent)</figcaption>
        </figure>
        <figure>
          <svg viewBox={`0 0 ${BAR_W} ${BAR_H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="How strongly the echo scales each subcarrier">
            <Axes frame={bFrame} xTicks={[0, 16, 32, 48, 64]} yTicks={[0, 1]} />
            {/* Above the plot, so the tallest bars cannot cover it. */}
            <text x={bFrame.left + 4} y={13} fontSize={10} fill={INK.dim}>
              channel gain
            </text>
            {gains.map((g, c) => (
              <rect key={c} x={bFrame.x(c) + 0.5} width={Math.max(1, bFrame.x(1) - bFrame.x(0) - 1)} y={bFrame.y(g)} height={bFrame.y(0) - bFrame.y(g)} fill={colourOf(c)} opacity={0.85} />
            ))}
          </svg>
          <figcaption className="mt-1 text-center text-[11px] text-muted-foreground">the echo’s effect on each of {N} subcarriers</figcaption>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <DemoStat value={`${frame.bitErrors} / ${totalBits}`} label="bit errors" alarming={frame.bitErrors > 0} />
            <DemoStat value={`${fmt(100 * efficiency, 0)}%`} label="air time carrying data" />
          </div>
        </figure>
      </div>
      <DemoControls>
        <DemoCallout tone={ber > 0.01 ? 'rose' : undefined}>{message}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Modulation"
            options={[
              { value: 'qpsk', label: 'QPSK (2 bits)' },
              { value: '16qam', label: '16-QAM (4 bits)' },
            ]}
            value={modulation}
            onValueChange={setModulation}
          />
          <ToggleButton pressed={equalize} onPressedChange={setEqualize}>
            Equaliser
          </ToggleButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="echo delay (samples)" value={echo} min={0} max={20} onValueChange={setEcho} />
          <LabeledSlider label="cyclic prefix (samples)" value={prefix} min={0} max={20} onValueChange={setPrefix} />
          <LabeledSlider label="signal to noise (dB)" value={snr} min={5} max={40} onValueChange={setSnr} displayValue={snr >= 40 ? 'no noise' : `${snr}`} />
        </div>
        <DemoNote>
          {SYMBOLS} bursts of {N} subcarriers carrying random bits; the echo has 60% of the direct signal’s strength. Real 802.11a Wi-Fi also uses a
          64-point FFT, with 48 data subcarriers, 4 pilots and a 16-sample prefix; here all 64 carry data and the receiver is told the channel rather than
          measuring it from pilots.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
