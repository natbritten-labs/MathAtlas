'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { earthLedger } from '@/lib/thermo/reversal';
import { useVisible } from '../Gas/shared';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { useRedraw } from './shared';

/** Zooming out from a broken egg: each bit of low entropy was borrowed from something lower still. */

const STROKE = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

interface Stage {
  name: string;
  order: string;
  source: string;
  open?: boolean;
  icon: React.ReactNode;
}

const STAGES: Stage[] = [
  {
    name: 'An egg',
    order: 'Whole, it is one of the few arrangements of its atoms with a shell outside, a yolk inside and no mixing. Broken, it is one of very many.',
    source: 'It did not come together by chance. A hen made it.',
    icon: (
      <g {...STROKE}>
        <path d="M32 10c10 0 17 16 17 27a17 17 0 0 1-34 0c0-11 7-27 17-27z" />
        <path d="m24 30 5 5 4-6 5 6 4-5" stroke={INK.accent} />
      </g>
    ),
  },
  {
    name: 'A hen',
    order: 'A hen builds eggs by making far more disorder elsewhere: it gives off heat, breath and droppings all day. No law is broken by that, or by any other living thing.',
    source: 'It runs on food: ordered molecules, with energy that can do work.',
    icon: (
      <g {...STROKE}>
        <path d="M12 30c4 14 14 20 24 18 10-1 15-9 15-18l-9-5c-3-9-10-11-13-7-2 6-2 10-7 12z" />
        <path d="m51 22 5 3-5 3M32 48v8M39 47v9" />
        <path d="M40 20v.1" strokeWidth={4} />
      </g>
    ),
  },
  {
    name: 'Grain',
    order: 'Sugar and oxygen together are a low-entropy store. Burnt, they become carbon dioxide, water and heat.',
    source: 'A green leaf put them together, against that tendency, using light.',
    icon: (
      <g {...STROKE}>
        <path d="M32 58V18" />
        {[18, 28, 38].map((y) => (
          <path key={y} d={`M32 ${y + 8}c-9 0-11-6-11-10 6 0 11 3 11 10zm0 0c9 0 11-6 11-10-6 0-11 3-11 10z`} />
        ))}
      </g>
    ),
  },
  {
    name: 'Sunlight',
    order: 'The Earth sends back as much energy as it receives. But it arrives as a few energetic photons and leaves as many feeble ones, and many have more arrangements than few. Life lives on the difference.',
    source: 'For that, the light must come from something much hotter than the sky it leaves by.',
    icon: (
      <g {...STROKE}>
        <circle cx="32" cy="32" r="11" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} d="M32 8v8" transform={`rotate(${a} 32 32)`} />
        ))}
      </g>
    ),
  },
  {
    name: 'Hot Sun, dark sky',
    order: 'One small disc at 5800 K in a sky near 3 K is very far from equilibrium. If the whole sky were as hot as the Sun, there would be plenty of energy and nothing to live on.',
    source: 'The Sun is hot because gravity gathered a cloud and squeezed it until hydrogen, left unburnt from the early universe, began to fuse.',
    icon: (
      <g {...STROKE}>
        <circle cx="22" cy="40" r="10" fill={INK.work} stroke={INK.work} />
        {[
          [44, 14],
          [54, 34],
          [12, 14],
          [48, 52],
          [34, 10],
        ].map(([x, y]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y}v.1`} strokeWidth={3} />
        ))}
      </g>
    ),
  },
  {
    name: 'A gathering cloud',
    order: 'With gravity, a smooth cloud is the unlikely state. Falling together is what it tends to do, so a spread-out cloud is a store of low entropy waiting to be spent.',
    source: 'So the matter must once have been spread smoothly. See “Gravity clumps”, the next tab.',
    icon: (
      <g {...STROKE}>
        <path d="M32 32c2-4 8-3 8 2s-7 9-13 6-7-13 0-18 18-2 20 7-4 20-15 20S11 41 12 30" />
      </g>
    ),
  },
  {
    name: 'A smooth beginning',
    order: 'The oldest light, from about 380,000 years after the Big Bang, is the same in every direction to about one part in 100,000. Matter was hot and mixed, which is ordinary, but spread smoothly, which for gravity is extraordinary.',
    source: 'Why did it begin so? This is an open problem. Taking it as a plain fact about the world is called the past hypothesis.',
    open: true,
    icon: (
      <g {...STROKE}>
        {[14, 23, 32, 41, 50].map((y) => (
          <path key={y} d={`M12 ${y}v.1M22 ${y + 1}v.1M32 ${y}v.1M42 ${y - 1}v.1M52 ${y}v.1`} strokeWidth={3} />
        ))}
      </g>
    ),
  },
];
const SUNLIGHT = 3;

/** Photons falling on the Earth and leaving it, in their proper proportion. */
function SunlightScene({ sun, running }: { sun: number; running: boolean }) {
  const [tick, redraw] = useRedraw();
  const time = useRef(0);
  const ledger = earthLedger(sun);
  useAnimationLoop((dt) => {
    time.current += dt;
    redraw();
  }, running);
  const ref = useCanvas(
    (ctx, w, h) => {
      const t = time.current;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(44, h / 5);
      const wave = (x: number, y: number, angle: number, length: number, waves: number, colour: string, width: number, alpha: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const u = i / 80;
          const py = 4 * Math.sin(2 * Math.PI * waves * u) * Math.sin(Math.PI * u);
          if (i === 0) ctx.moveTo(u * length, py);
          else ctx.lineTo(u * length, py);
        }
        ctx.stroke();
        ctx.restore();
      };
      const phase = (t * 0.35) % 1;
      const reach = 0.62 * h;
      // One photon in...
      const x = -50 + phase * (cx - r + 10);
      if (x < cx - r - 4) wave(x, cy, 0, 46, Math.max(1, Math.min(8, sun / 900)), INK.work, 2.5, 1);
      // ...and, spread all round, as many out as carry the same energy.
      const out = Math.max(1, Math.round(ledger.photons));
      for (let k = 0; k < out; k++) {
        const a = 2 * Math.PI * ((k * 0.618034) % 1);
        const d = r + 4 + (reach - r) * ((phase + ((k * 0.37) % 1)) % 1);
        wave(cx + d * Math.cos(a), cy + d * Math.sin(a), a, 34, 1, INK.hot, 1.5, Math.max(0, 1 - (d - r) / (reach - r)));
      }
      disc(ctx, cx, cy, r, '#1d4ed8');
      disc(ctx, cx - r * 0.2, cy - r * 0.15, r * 0.35, '#16a34a');
      disc(ctx, cx + r * 0.35, cy + r * 0.3, r * 0.25, '#16a34a');
      label(ctx, 'one photon in', 12, cy - 22, INK.work);
      label(ctx, `about ${out} out`, w - 12, 18, INK.hot, 'right');
    },
    [tick, sun],
  );
  return <canvas ref={ref} className="h-[220px] w-full sm:h-[260px]" role="img" aria-label={`For each photon of light the Earth absorbs, about ${Math.round(ledger.photons)} infrared photons leave it.`} />;
}

/** The slider and the Earth's accounts. */
function SunlightControls({ sun, setSun }: { sun: number; setSun: (value: number) => void }) {
  const ledger = earthLedger(sun);
  return (
    <>
      <LabeledSlider
        label="Temperature of the light coming in (same total energy)"
        value={sun}
        displayValue={`${sun} K${sun === 5800 ? ' (the Sun)' : ''}`}
        min={260}
        max={8000}
        step={20}
        onValueChange={setSun}
        tone="amber"
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={`${fixed(ledger.power / 1e15, 0)} × 10¹⁵ W`} label="light absorbed, and infrared given back" tone="orange" />
        <DemoStat value={`${fixed(ledger.temperature, 0)} K`} label="temperature at which the Earth radiates it" tone="rose" />
        <DemoStat value={fixed(ledger.photons, 1)} label="photons out for each photon in (ratio of temperatures)" />
        <DemoStat value={`${fixed(ledger.made / 1e12, 0)} × 10¹² J/K`} label="net entropy sent to space each second" tone="purple" />
      </div>
    </>
  );
}

export function OriginPanel() {
  const [stage, setStage] = useState(0);
  const [sun, setSun] = useState(5800);
  const [visible, watch] = useVisible();
  const s = STAGES[stage];
  return (
    <div ref={watch}>
      <div className="p-3" style={{ background: INK.background }}>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {STAGES.map((item, i) => (
            <button
              key={item.name}
              type="button"
              onClick={() => setStage(i)}
              aria-pressed={i === stage}
              className={cn(
                'rounded-lg border p-2 text-center text-[11px] leading-tight transition-colors',
                i === stage ? 'border-rose-400 bg-rose-400/10 text-slate-100' : i < stage ? 'border-slate-600 text-slate-300' : 'border-slate-800 text-slate-500 hover:text-slate-300',
              )}
            >
              <svg viewBox="0 0 64 64" className="mx-auto h-12 w-12" aria-hidden>
                {item.icon}
              </svg>
              {i > 0 && <span aria-hidden>← </span>}
              {item.name}
            </button>
          ))}
        </div>
        {stage === SUNLIGHT ? (
          <SunlightScene sun={sun} running={visible} />
        ) : (
          <div className="flex flex-col items-center gap-4 p-5 text-slate-200 sm:flex-row">
            <svg viewBox="0 0 64 64" className="h-40 w-40 shrink-0" aria-hidden>
              {s.icon}
            </svg>
            <p className="text-sm leading-relaxed">{s.order}</p>
          </div>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setStage((v) => Math.min(STAGES.length - 1, v + 1))} disabled={stage === STAGES.length - 1}>
            Ask where that came from
          </ActionButton>
          <ActionButton onClick={() => setStage((v) => Math.max(0, v - 1))} disabled={stage === 0}>
            Back
          </ActionButton>
          <ActionButton onClick={() => setStage(0)} disabled={stage === 0}>
            Start from the egg
          </ActionButton>
        </div>
        {stage === SUNLIGHT && <SunlightControls sun={sun} setSun={setSun} />}
        <DemoCallout tone={s.open ? 'amber' : undefined}>
          {stage === SUNLIGHT && <>{s.order} </>}
          {s.source}
        </DemoCallout>
        <DemoNote>
          Each step is a place where entropy was low, and the next says what paid for it. The figures for sunlight use a solar constant of 1361 W per square
          metre, 30% of it reflected, and radiation entropy of 4E/3T for energy E; the Sun and the Earth are treated as simple black bodies.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
