'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { extremes } from '@/lib/topology/compactness';
import { INK } from '../shared/palette';

/**
 * The extreme value theorem: drag a continuous function on [0, 1] and see its maximum and minimum
 * attained; remove an endpoint, or move one value off the graph, and they may only be approached.
 */

type Domain = 'closed' | 'open' | 'left-closed' | 'right-closed' | 'reciprocal';

const DOMAINS: { value: Domain; label: string }[] = [
  { value: 'closed', label: '[0, 1]' },
  { value: 'open', label: '(0, 1)' },
  { value: 'left-closed', label: '[0, 1)' },
  { value: 'right-closed', label: '(0, 1]' },
  { value: 'reciprocal', label: '1/x on (0, 1]' },
];

const KX = [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1];
const W = 460;
const H = 240;
const sx = (x: number) => 24 + x * (W - 48);
const sy = (y: number) => H / 2 - y * (H / 2 - 20);
const JUMP = 3;

export function ExtremeValues() {
  const [domain, setDomain] = useState<Domain>('closed');
  const [ys, setYs] = useState([0.2, 0.5, 0.1, 0.85, -0.3, 0.3, 0.6]);
  const [jump, setJump] = useState(false);
  const [depth, setDepth] = useState(2);
  const drag = useRef<number | null>(null);

  if (domain === 'reciprocal') {
    const xMin = 10 ** -depth;
    return (
      <DemoFrame>
        <div className="border-b p-3">
          <OptionGroup aria-label="Domain" options={DOMAINS} value={domain} onValueChange={setDomain} />
        </div>
        <Reciprocal xMin={xMin} />
        <DemoControls>
          <LabeledSlider label="Look down to x =" value={depth} min={0} max={12} step={0.5} displayValue={`10^−${depth}`} onValueChange={setDepth} />
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={(1 / xMin).toExponential(2)} label={`Largest value of 1/x on [10^−${depth}, 1]`} alarming />
            <DemoStat value="none" label="Maximum on (0, 1]" alarming />
          </div>
          <DemoCallout tone="rose">
            1/x is continuous on (0, 1], but it has no maximum: on [x, 1] its largest value is 1/x, and that grows without limit as x approaches 0. A continuous function
            on a compact set is bounded; (0, 1] is not compact, since it is missing the point 0 that its points crowd towards.
          </DemoCallout>
        </DemoControls>
      </DemoFrame>
    );
  }

  const loClosed = domain === 'closed' || domain === 'left-closed';
  const hiClosed = domain === 'closed' || domain === 'right-closed';
  const override = jump ? { index: JUMP, y: ys[JUMP] > 0 ? -0.95 : 0.95 } : undefined;
  const e = extremes(KX, ys, loClosed, hiClosed, override);
  const path = KX.map((x, i) => `${i ? 'L' : 'M'}${sx(x)} ${sy(ys[i])}`).join(' ');
  const fmt = (v: number) => v.toFixed(2);

  const pick = (ev: React.PointerEvent<SVGSVGElement>, start: boolean) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const px = ((ev.clientX - rect.left) / rect.width) * W;
    const py = ((ev.clientY - rect.top) / rect.height) * H;
    if (start) {
      let best = 0;
      KX.forEach((x, i) => {
        if (Math.abs(sx(x) - px) < Math.abs(sx(KX[best]) - px)) best = i;
      });
      drag.current = best;
    }
    if (drag.current === null) return;
    const y = Math.max(-1, Math.min(1, (H / 2 - py) / (H / 2 - 20)));
    const k = drag.current;
    setYs((old) => old.map((v, i) => (i === k ? Math.round(y * 100) / 100 : v)));
  };

  const marker = (x: number | null, value: number, colour: string, key: string) => {
    const at = x ?? KX[ys.findIndex((y) => Math.abs(y - value) < 1e-12)] ?? 0;
    return (
      <g key={key}>
        <line x1={sx(0)} x2={sx(1)} y1={sy(value)} y2={sy(value)} stroke={colour} strokeDasharray="4 4" strokeWidth={1} opacity={0.7} />
        <circle cx={sx(at)} cy={sy(value)} r={7} fill={x === null ? INK.background : colour} stroke={colour} strokeWidth={2.5} />
      </g>
    );
  };

  const missing = e.supAt === null || e.infAt === null;

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup aria-label="Domain" options={DOMAINS} value={domain} onValueChange={setDomain} />
      </div>
      <div className="p-2" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          className="touch-none select-none"
          role="img"
          aria-label={`A function on ${DOMAINS.find((d) => d.value === domain)!.label}. Supremum ${fmt(e.sup)}, ${e.supAt === null ? 'not attained' : `attained at ${e.supAt.toFixed(2)}`}; infimum ${fmt(e.inf)}, ${e.infAt === null ? 'not attained' : `attained at ${e.infAt.toFixed(2)}`}.`}
          onPointerDown={(ev) => pick(ev, true)}
          onPointerMove={(ev) => drag.current !== null && pick(ev, false)}
          onPointerUp={() => (drag.current = null)}
          onPointerLeave={() => (drag.current = null)}
        >
          <line x1={sx(0)} x2={sx(1)} y1={sy(0)} y2={sy(0)} stroke={INK.grid} />
          <path d={path} fill="none" stroke={INK.space} strokeWidth={2.5} />
          {jump && (
            <g>
              <circle cx={sx(KX[JUMP])} cy={sy(ys[JUMP])} r={5} fill={INK.background} stroke={INK.space} strokeWidth={2} />
              <circle cx={sx(KX[JUMP])} cy={sy(override!.y)} r={5} fill={INK.space} />
            </g>
          )}
          {[0, 1].map((x) => {
            const closed = x === 0 ? loClosed : hiClosed;
            return <circle key={x} cx={sx(x)} cy={sy(ys[x === 0 ? 0 : 6])} r={5} fill={closed ? INK.space : INK.background} stroke={INK.space} strokeWidth={2} />;
          })}
          {marker(e.supAt, e.sup, INK.open, 'sup')}
          {marker(e.infAt, e.inf, INK.closed, 'inf')}
          {KX.map((x, i) =>
            jump && i === JUMP ? null : <circle key={i} cx={sx(x)} cy={sy(ys[i])} r={9} fill="transparent" stroke={INK.space} strokeOpacity={0.35} className="cursor-ns-resize" />,
          )}
        </svg>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={jump} onPressedChange={setJump} tone="rose">
            Move the value at x = 1/2 off the graph
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(e.sup)} label="Supremum (green line)" />
          <DemoStat value={e.supAt === null ? 'not attained' : `at x = ${e.supAt.toFixed(2)}`} label="Maximum" alarming={e.supAt === null} />
          <DemoStat value={fmt(e.inf)} label="Infimum (rose line)" />
          <DemoStat value={e.infAt === null ? 'not attained' : `at x = ${e.infAt.toFixed(2)}`} label="Minimum" alarming={e.infAt === null} />
        </div>
        <DemoCallout tone={missing ? 'rose' : 'emerald'}>
          {!missing ? (
            <>
              Both extremes are attained, at the filled dots. {domain === 'closed' && !jump ? 'On [0, 1] that is guaranteed for every continuous function: drag the points as you like, it never fails.' : 'Here they happen to be attained at points that are in the domain; drag an extreme to an end that is missing and see what happens.'}
            </>
          ) : jump ? (
            <>
              The value at 1/2 has been moved off the graph, so the function is no longer continuous there. The graph still climbs towards {fmt(ys[JUMP])} near x = 1/2,
              but the function never takes that value: the hollow dot. Without continuity the theorem fails even on [0, 1].
            </>
          ) : (
            <>
              The {e.supAt === null ? 'supremum' : 'infimum'} is approached at a missing endpoint (hollow dot) and never reached: there are points of the domain as close to it
              as you like, but none at it. With the endpoint put back, [0, 1] is compact and the extreme is attained.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Drag the seven points up and down; the function joins them with straight lines, so its extremes are at those points and can be found exactly. A value counts as
          attained only at a point that is in the domain and has that value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Reciprocal({ xMin }: { xMin: number }) {
  // Plot 1/x on [xMin, 1] with a log scale in y, so the growth is visible at every depth.
  const top = Math.log10(1 / xMin);
  const yMax = Math.max(1, top);
  const pts = Array.from({ length: 200 }, (_, k) => {
    const x = xMin + ((1 - xMin) * k) / 199;
    return [x, Math.log10(1 / x)] as const;
  });
  const px = (x: number) => 24 + x * (W - 48);
  const py = (l: number) => H - 20 - (l / yMax) * (H - 40);
  return (
    <div className="p-2" style={{ background: INK.background }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`1/x on [${xMin}, 1], on a logarithmic scale; its largest value there is ${(1 / xMin).toExponential(1)}.`}>
        <line x1={px(0)} x2={px(1)} y1={py(0)} y2={py(0)} stroke={INK.grid} />
        <path d={pts.map(([x, l], k) => `${k ? 'L' : 'M'}${px(x).toFixed(1)} ${py(l).toFixed(1)}`).join(' ')} fill="none" stroke={INK.space} strokeWidth={2.5} />
        <circle cx={px(xMin)} cy={py(top)} r={6} fill={INK.closed} />
        <text x={px(0) + 4} y={14} fontSize={10} fill={INK.dim}>
          log₁₀ of 1/x
        </text>
      </svg>
    </div>
  );
}
