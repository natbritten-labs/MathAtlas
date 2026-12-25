'use client';

import React, { useMemo } from 'react';
import { DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { tally } from '@/lib/algebraic-geometry/cover';
import { genusReport } from '@/lib/algebraic-geometry/monodromy';
import { degree } from '@/lib/algebraic-geometry/poly';
import { useCanvas } from '@/components/WavesAndOptics/shared/kit';
import { capital, DemoCallout, Examples, INK, label, PIECES, PolyInput, plural, usePoly, words } from '../shared/kit';
import { useCurve } from '../shared/curves';

const LIST = [
  { name: 'Four ovals', value: '(4x^2 + y^2 - 4)*(x^2 + 4y^2 - 4) + 1/2' },
  { name: 'Smooth cubic', value: 'y^2 - x^3 + x' },
  { name: 'Looped cubic', value: 'y^2 - x^3 - x^2' },
  { name: 'Fifth power', value: 'y^2 - x^5 + x' },
  { name: 'Fermat’s fifth', value: 'x^5 + y^5 - 1' },
  { name: 'Two circles', value: '(x^2 + y^2 - 1)*(x^2 + y^2 - 4)' },
];

/** A closed surface with holes, drawn as a row of rounded lobes. */
function body(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, g: number, colour: string) {
  const r = h / 2;
  ctx.save();
  const glow = ctx.createLinearGradient(x, y - r, x, y + r);
  glow.addColorStop(0, colour);
  glow.addColorStop(1, '#1e1b4b');
  ctx.beginPath();
  if (g < 2) ctx.ellipse(x, y, g === 1 ? w / 2 : r, r, 0, 0, 7);
  else {
    // a wavy outline with one lobe for each hole
    const L = w / g;
    const x0 = x - w / 2;
    ctx.moveTo(x0, y);
    const waist = r * 0.72;
    for (const side of [-1, 1]) for (let k = 0; k < g; k++) {
      const i = side < 0 ? k : g - 1 - k;
      // walk along the top from one end to the other, then back along the bottom
      const way = side < 0 ? 1 : -1;
      const [a, m, b] = [0, 0.5, 1].map((u) => x0 + (i + (side < 0 ? u : 1 - u)) * L);
      const [first, final] = [k === 0, k === g - 1];
      ctx.bezierCurveTo(first ? a : a + way * L * 0.2, y + side * (first ? r * 0.75 : waist), m - way * L * 0.28, y + side * r, m, y + side * r);
      ctx.bezierCurveTo(m + way * L * 0.28, y + side * r, final ? b : b - way * L * 0.2, y + side * (final ? r * 0.75 : waist), b, final ? y : y + side * waist);
    }
  }
  ctx.closePath();
  ctx.fillStyle = glow;
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.stroke();
  const L = w / Math.max(1, g);
  for (let k = 0; k < g; k++) {
    const m = x - w / 2 + (k + 0.5) * L;
    const s = Math.min(L * 0.27, r * 0.62);
    const t = s * 0.42;
    ctx.beginPath();
    ctx.moveTo(m - s * 0.82, y + t * 0.15);
    ctx.quadraticCurveTo(m, y + t * 1.9, m + s * 0.82, y + t * 0.15);
    ctx.quadraticCurveTo(m, y - t * 1.4, m - s * 0.82, y + t * 0.15);
    ctx.fillStyle = INK.background;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(m - s, y - t * 0.2);
    ctx.quadraticCurveTo(m, y + t * 2.25, m + s, y - t * 0.2);
    ctx.stroke();
  }
  ctx.restore();
}
/** "3·1·1": the sizes of the groups of sheets that are joined. */
const join = (c: number[]) => c.join(' + ');

export function CountTheHoles() {
  const state = usePoly(LIST[0].value, 'xy', { maxDegree: 6, check: (p) => (degree(p) < 1 ? 'Type an equation with x or y in it.' : null) });
  const { c, message } = useCurve(state.poly);
  const r = useMemo(() => (c ? genusReport(c.reduced) : null), [c]);
  const t = useMemo(() => (r ? tally(r) : []), [r]);
  const d = c ? degree(c.reduced) : 0;
  const most = ((d - 1) * (d - 2)) / 2;
  const total = t.reduce((n, p) => n + p.genus, 0);
  const lines = r?.vertical ?? 0;
  const n = t.length;
  const canvas = useCanvas((ctx, w, h) => {
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, w, h);
    if (!n) return;
    const cols = Math.min(n, w < 500 ? 2 : 4);
    const rows = Math.ceil(n / cols);
    t.forEach((p, i) => {
      const [cw, ch] = [w / cols, h / rows];
      const [x, y] = [cw * ((i % cols) + 0.5), ch * (Math.floor(i / cols) + 0.46)];
      const tall = Math.min(ch * 0.56, 150, (cw * 0.86) / Math.max(1, Math.min(p.genus, 10) * 0.62));
      body(ctx, x, y, Math.min(cw * 0.86, tall * (p.genus <= 1 ? 1.75 : 0.95 * Math.min(p.genus, 10))), tall, Math.min(p.genus, 10), PIECES[i % PIECES.length]);
      label(ctx, `genus ${p.genus}`, x, y + tall / 2 + 18, INK.text, 'center', 'bold 13px ui-sans-serif, system-ui, sans-serif');
    });
  }, [t, n]);
  const p = t[0];
  return (
    <DemoFrame>
      <div className="relative h-[230px] w-full sm:h-[280px]" style={{ background: INK.background }}>
        <canvas ref={canvas} role="img" aria-label={n ? t.map((v) => `A closed surface with ${words(v.genus, 'hole')}`).join('. ') : 'No surface'} className="absolute inset-0 h-full w-full" />
      </div>
      <DemoControls>
        <PolyInput state={state} label="Equation of the curve" />
        <Examples items={LIST} onPick={state.setText} />
        {p && r && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <caption className="mb-1.5 text-left text-muted-foreground">{n > 1 ? 'The first piece, place by place' : 'Place by place'}</caption>
              <thead className="text-muted-foreground">
                <tr><th className="py-1 pr-3 font-medium">Place</th><th className="py-1 pr-3 font-medium">How the sheets are grouped</th><th className="py-1 text-right font-medium">Missing points</th></tr>
              </thead>
              <tbody className="tabular-nums">
                {p.places.map((v, i) => ({ ...v, i })).filter((v) => v.missing || v.i === p.places.length - 1).slice(-9).map((v) => {
                  const b = r.sheets.branch[v.i];
                  return (
                    <tr key={v.i} className="border-t">
                      <td className="py-1 pr-3 font-mono">{b ? `${b.re.toFixed(2)}${Math.abs(b.im) > 5e-3 ? ` ${b.im < 0 ? '−' : '+'} ${Math.abs(b.im).toFixed(2)}i` : ''}`.replace(/^-/, '−') : 'infinity'}</td>
                      <td className="py-1 pr-3 font-mono">{join(v.cycles)}</td>
                      <td className="py-1 text-right font-mono">{v.missing}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {p.places.filter((v) => v.missing).length > 9 && <p className="mt-1 text-xs text-muted-foreground">Only the last nine rows are shown.</p>}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={r ? n + lines : '—'} label={r && n + lines === 1 ? 'complex piece' : 'complex pieces'} />
          <DemoStat value={p ? `${2 * p.sheets} − ${2 * p.sheets - p.euler}` : '—'} label={n > 1 ? 'Euler number of the first piece' : 'Euler number'} />
          <DemoStat value={r ? total : '—'} label={n > 1 ? 'holes in all' : 'holes: the genus'} />
          <DemoStat value={most} label={`most for degree ${d}: (d − 1)(d − 2)/2`} />
        </div>
        <DemoCallout>
          {!c ? (
            <p>{message}</p>
          ) : !r ? (
            <p>The sheets of this curve run too close together to be followed safely, so no count is given.</p>
          ) : !p ? (
            <p>This curve is made only of upright lines. Each is a sphere, once its point at infinity is added.</p>
          ) : (
            <>
              <p>
                <strong>{n + lines > 1 ? `${capital(words(n + lines, 'closed surface'))}, one for each piece.` : `${capital(words(p.genus, 'hole'))}.`}</strong>{n + lines > 1 ? ` For the first ${n > 1 ? 'one' : 'of them'}:` : ''} {plural(p.sheets, 'sheet')} would give {plural(p.sheets, 'sphere')}, with Euler number {2 * p.sheets}. {p.euler === 2 * p.sheets ? 'Nothing is missing.' : `Wherever sheets join, points are missing, ${2 * p.sheets - p.euler} in all.`} That leaves {`${p.euler}`.replace('-', '−')}, and a closed surface with g holes has Euler number 2 − 2g.{lines ? ` The ${words(lines, 'upright line')} of this curve ${lines === 1 ? 'is a sphere' : 'are spheres'} and ${lines === 1 ? 'is' : 'are'} not drawn.` : ''}
              </p>
              <p className="mt-2">
                {n + lines === 1 && total === most ? 'This is the most that the degree allows, so the curve is smooth everywhere, also at infinity.' : n + lines === 1 ? `The degree would allow ${most}. The missing ${most - total} ${most - total === 1 ? 'was' : 'were'} used up by singular points, some of them perhaps complex or at infinity.` : ''}
                {n + lines === 1 && c.closed > 0 && ` Real curves obey a rule too: no more than g + 1 = ${total + 1} separate pieces. This one has ${plural(c.closed, 'closed loop')} in the plane.`}
              </p>
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
