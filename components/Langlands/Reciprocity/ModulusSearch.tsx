'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { gcd } from '@/lib/langlands/arith';
import { patternLabel } from '@/lib/langlands/polymod';
import { type ClassMix, type PrimeSplit, SplitScanner, getPolynomial, purityAnalysis, purityScan } from '@/lib/langlands/reciprocity';
import {
  FONT,
  INK,
  MONO,
  type Plot,
  disc,
  drawAxes,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Legend, keyDegrees, patternColour, patternPhrase, percent, withAlpha } from './shared';

/**
 * Is there a modulus m such that p mod m decides how a polynomial factors
 * modulo p? The wheel shows the unit classes modulo m, each a pie of the
 * factorisation patterns among the primes up to 20,000 in that class. The
 * chart below scans m = 2 … 120 and plots the share of primes that sit in a
 * single-pattern class. Abelian Galois groups reach 100%; the others never do.
 */

const PRIME_LIMIT = 20_000;
const M_MIN = 2;
const M_MAX = 120;
const PRESETS = ['x2+1', 'x2-5', 'x3-3x+1', 'phi5', 'phi7', 'x3-2', 'x3-x-1', 'x4-2'] as const;
const WHEEL_HEIGHT = 340;
const CHART_HEIGHT = 180;
const CHART_MARGIN = { left: 46, right: 14, top: 14, bottom: 38 };
const SCAN_PER_SECOND = 40;

const SHORT: Record<string, string> = { phi5: 'Φ₅', phi7: 'Φ₇' };
const NAMES: Record<string, string> = {
  phi5: 'Φ₅ = x⁴ + x³ + x² + x + 1',
  phi7: 'Φ₇ = x⁶ + x⁵ + ⋯ + x + 1',
};

/** The law that holds at the polynomial's modulus and at every multiple of it. */
const LAWS: Record<string, string> = {
  'x2+1': 'Two roots when p ≡ 1 mod 4, none when p ≡ 3 mod 4.',
  'x2-5': 'Two roots when p ≡ 1 or 4 mod 5, none when p ≡ 2 or 3 mod 5.',
  'x3-3x+1': 'It splits completely when p ≡ 1 or 8 mod 9, and is irreducible otherwise.',
  phi5: 'Every factor has the same degree: the multiplicative order of p modulo 5, the smallest k with pᵏ ≡ 1.',
  phi7: 'Every factor has the same degree: the multiplicative order of p modulo 7, the smallest k with pᵏ ≡ 1.',
};

/** Finished tables of splits, kept across polynomial changes. */
const TABLES = new Map<string, PrimeSplit[]>();

function phi(m: number): number {
  let count = 0;
  for (let r = 1; r <= m; r++) if (gcd(r, m) === 1) count++;
  return count;
}

function describeMix(c: ClassMix): string {
  return c.counts.map(([key, n]) => `${n} ${key === '' ? 'constant' : key}`).join(', ');
}

export function ModulusSearch() {
  const [polyId, setPolyId] = useState<string>('x2+1');
  const [modulus, setModulus] = useState(4);
  const [selected, setSelected] = useState<number | null>(null);
  const [scanned, setScanned] = useState(M_MIN - 1);
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const scannerRef = useRef<SplitScanner | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const plotRef = useRef<Plot | null>(null);

  const poly = getPolynomial(polyId);
  const name = NAMES[polyId] ?? poly.label;
  const splits = TABLES.get(polyId) ?? null;

  // wait until the demo is on screen before factoring anything
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // factor the polynomial modulo every prime up to 20,000, a slice per frame
  useChunkedLoop(
    (budgetMs) => {
      let scanner = scannerRef.current;
      if (!scanner || scanner.coeffs !== poly.coeffs) {
        scanner = new SplitScanner(poly.coeffs, PRIME_LIMIT);
        scannerRef.current = scanner;
      }
      const finished = scanner.step(budgetMs);
      setProgress(scanner.done / scanner.total);
      if (finished) {
        TABLES.set(polyId, scanner.splits);
        return false;
      }
      return true;
    },
    visible && splits === null,
    { budgetMs: 8 }
  );

  const purities = useMemo(() => (splits ? purityScan(splits, M_MIN, M_MAX) : []), [splits]);
  const report = useMemo(() => (splits ? purityAnalysis(splits, modulus) : null), [splits, modulus]);

  // once the table is ready, sweep m across the chart; "Scan" replays the sweep
  const scanning = visible && splits !== null && scanned < M_MAX;
  useAnimationLoop((dt) => setScanned((s) => Math.min(M_MAX, s + dt * SCAN_PER_SECOND)), scanning);

  const choosePoly = (id: string) => {
    setPolyId(id);
    setSelected(null);
    setScanned(M_MIN - 1);
    setProgress(TABLES.has(id) ? 1 : 0);
  };
  const chooseModulus = (m: number) => {
    setModulus(Math.max(M_MIN, Math.min(M_MAX, Math.round(m))));
    setSelected(null);
  };
  const rescan = () => setScanned(M_MIN - 1);

  const scannedTo = Math.floor(scanned);
  const best = useMemo(() => {
    let top: { m: number; purity: number } | null = null;
    for (const entry of purities) {
      if (entry.m > scannedTo) break;
      if (!top || entry.purity > top.purity) top = entry;
    }
    return top;
  }, [purities, scannedTo]);

  // ── the wheel of residue classes ──
  const wheelRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) / 2 - 38;
      if (!report) {
        label(ctx, `factoring ${name} modulo the primes up to ${PRIME_LIMIT.toLocaleString('en-US')}…`, cx, cy - 10, INK.dim, 'center', FONT);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.fillRect(cx - 80, cy + 10, 160, 5);
        ctx.fillStyle = INK.galois;
        ctx.fillRect(cx - 80, cy + 10, 160 * progress, 5);
        return;
      }
      const m = report.modulus;
      const pie = Math.max(2.5, Math.min(22, ((Math.PI * radius) / m) * 0.9));
      const angle = (r: number) => -Math.PI / 2 + (2 * Math.PI * r) / m;

      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.stroke();

      // residues that share a factor with m hold at most one prime: small grey marks
      const units = new Set(report.classes.map((c) => c.residue));
      if (m <= 60) {
        for (let r = 0; r < m; r++) {
          if (units.has(r)) continue;
          disc(ctx, cx + radius * Math.cos(angle(r)), cy + radius * Math.sin(angle(r)), 1.5, 'rgba(148, 163, 184, 0.35)');
        }
      }

      const showNumbers = report.classes.length <= 24;
      for (const c of report.classes) {
        const a = angle(c.residue);
        const px = cx + radius * Math.cos(a);
        const py = cy + radius * Math.sin(a);
        if (c.total === 0) {
          disc(ctx, px, py, Math.min(pie, 3), 'rgba(148, 163, 184, 0.35)');
        } else {
          let start = -Math.PI / 2;
          for (const [key, n] of c.counts) {
            const end = start + (2 * Math.PI * n) / c.total;
            ctx.fillStyle = patternColour(keyDegrees(key));
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.arc(px, py, pie, start, end);
            ctx.closePath();
            ctx.fill();
            start = end;
          }
          if (c.pure && pie >= 4) {
            ctx.strokeStyle = INK.match;
            ctx.lineWidth = pie >= 10 ? 2.5 : 1.5;
            ctx.beginPath();
            ctx.arc(px, py, pie + (pie >= 10 ? 3.5 : 2), 0, 2 * Math.PI);
            ctx.stroke();
          }
        }
        if (c.residue === selected) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, py, pie + 7, 0, 2 * Math.PI);
          ctx.stroke();
        }
        if (showNumbers || c.residue === selected) {
          const out = radius + pie + 15;
          label(ctx, String(c.residue), cx + out * Math.cos(a), cy + out * Math.sin(a), c.residue === selected ? INK.accent : INK.dim, 'center', MONO);
        }
      }

      const pure = report.purity === 1;
      label(ctx, `p mod ${m}`, cx, cy - 34, INK.dim, 'center', FONT);
      label(ctx, percent(report.purity, report.purity === 1 || report.purity === 0 ? 0 : 1), cx, cy - 6, pure ? INK.match : INK.text, 'center', 'bold 26px ui-sans-serif, system-ui, sans-serif');
      label(ctx, 'of primes in a pure class', cx, cy + 18, INK.dim, 'center', FONT);
      label(ctx, `${report.pureClasses} of ${report.classes.length} classes pure`, cx, cy + 36, pure ? INK.match : INK.muted, 'center', FONT);
    },
    [report, selected, progress, name]
  );

  const onWheelPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!report) return;
    const [px, py] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const h = e.currentTarget.clientHeight;
    const radius = Math.min(w, h) / 2 - 38;
    const distance = Math.hypot(px - w / 2, py - h / 2);
    if (Math.abs(distance - radius) > 34) {
      if (e.type === 'pointerdown') setSelected(null);
      return;
    }
    const turn = (Math.atan2(py - h / 2, px - w / 2) + Math.PI / 2) / (2 * Math.PI);
    const m = report.modulus;
    const target = (((turn * m) % m) + m) % m;
    // nearest unit class round the wheel
    let bestResidue: number | null = null;
    let bestGap = Infinity;
    for (const c of report.classes) {
      const d = Math.min(Math.abs(c.residue - target), m - Math.abs(c.residue - target));
      if (d < bestGap) {
        bestGap = d;
        bestResidue = c.residue;
      }
    }
    setSelected(bestResidue);
  };

  // ── purity against the modulus ──
  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [M_MIN - 0.5, M_MAX + 0.5], [0, 1.08], CHART_MARGIN);
      plotRef.current = plot;
      drawAxes(ctx, plot, [2, 20, 40, 60, 80, 100, 120], [0, 0.5, 1], {
        xLabel: 'modulus m',
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      // the target: every prime in a pure class
      ctx.save();
      ctx.strokeStyle = INK.truth;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(1));
      ctx.lineTo(plot.left + plot.width, plot.y(1));
      ctx.stroke();
      ctx.restore();

      const barWidth = Math.max(1, plot.width / (M_MAX - M_MIN + 1) - 1);
      for (const { m, purity } of purities) {
        if (m > scannedTo) break;
        const x = plot.x(m);
        ctx.fillStyle = purity === 1 ? INK.match : withAlpha(INK.galois, 0.75);
        const y = plot.y(purity);
        ctx.fillRect(x - barWidth / 2, y, barWidth, Math.max(1, plot.y(0) - y));
      }
      if (scanning && scannedTo < M_MAX) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.fillRect(plot.x(scanned + 0.5), plot.top, 1.5, plot.height);
      }
      // the modulus on the wheel
      const mx = plot.x(modulus);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx, plot.top);
      ctx.lineTo(mx, plot.top + plot.height);
      ctx.stroke();
      ctx.fillStyle = INK.accent;
      ctx.beginPath();
      ctx.moveTo(mx, plot.top + plot.height + 1);
      ctx.lineTo(mx - 5, plot.top + plot.height + 8);
      ctx.lineTo(mx + 5, plot.top + plot.height + 8);
      ctx.closePath();
      ctx.fill();
      const flip = mx > plot.left + plot.width - 60;
      label(ctx, `m = ${modulus}`, mx + (flip ? -6 : 6), plot.top + 9, INK.accent, flip ? 'right' : 'left', MONO);
    },
    [purities, scannedTo, scanned, scanning, modulus]
  );

  const onChartPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const plot = plotRef.current;
    if (!plot) return;
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const [px] = pointerPos(e);
    chooseModulus(plot.xInv(px));
  };

  // ── readouts ──
  const legend = useMemo(
    () =>
      poly.cycleTypes.map((c) => {
        const key = patternLabel(c.degrees);
        const phrase = patternPhrase(c.degrees);
        return { colour: patternColour(c.degrees), label: phrase.startsWith('(') ? key : `${key} (${phrase})` };
      }),
    [poly]
  );
  const selectedClass = report && selected !== null ? report.classes.find((c) => c.residue === selected) ?? null : null;
  const pure = report?.purity === 1;
  const scanDone = scannedTo >= M_MAX;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={wheelRef}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: WHEEL_HEIGHT }}
          aria-label={`The residue classes modulo ${modulus}, each showing the mix of factorisation patterns of ${name} among the primes in it`}
          onPointerDown={onWheelPointer}
          onPointerMove={onWheelPointer}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setSelected(null)}
        />
        <canvas
          ref={chartRef}
          className="block w-full cursor-ew-resize touch-none border-t border-white/10"
          style={{ height: CHART_HEIGHT }}
          aria-label="Share of primes lying in a pure residue class, for each modulus from 2 to 120"
          onPointerDown={onChartPointer}
          onPointerMove={onChartPointer}
        />
      </div>
      <DemoControls>
        <OptionGroup<string>
          aria-label="Polynomial"
          value={polyId}
          onValueChange={choosePoly}
          options={PRESETS.map((id) => ({ value: id, label: SHORT[id] ?? getPolynomial(id).label }))}
        />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Modulus m"
            min={M_MIN}
            max={M_MAX}
            value={modulus}
            displayValue={`m = ${modulus}`}
            onValueChange={chooseModulus}
          />
          <ActionButton onClick={() => chooseModulus(modulus - 1)} disabled={modulus <= M_MIN} aria-label="Decrease m by one">
            m − 1
          </ActionButton>
          <ActionButton onClick={() => chooseModulus(modulus + 1)} disabled={modulus >= M_MAX} aria-label="Increase m by one">
            m + 1
          </ActionButton>
          <ActionButton onClick={rescan} disabled={!splits || scanning} primary>
            {scanning ? 'Scanning…' : 'Scan every modulus'}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={report ? percent(report.purity, pure || report.purity === 0 ? 0 : 1) : '—'}
            label={`purity at m = ${modulus}: primes whose class has one pattern`}
            tone={pure ? 'emerald' : 'amber'}
          />
          <DemoStat
            value={report ? `${report.pureClasses} of ${report.classes.length}` : '—'}
            label={`pure classes among the ${phi(modulus)} units modulo ${modulus}`}
            tone={pure ? 'emerald' : undefined}
          />
          <DemoStat
            value={best ? `${percent(best.purity, best.purity === 1 || best.purity === 0 ? 0 : 1)} at m = ${best.m}` : '—'}
            label={scanDone ? `best modulus from ${M_MIN} to ${M_MAX}` : `best so far, scanned to m = ${Math.max(scannedTo, M_MIN - 1)}`}
            tone={best?.purity === 1 ? 'emerald' : undefined}
          />
          <DemoStat
            value={splits ? splits.length.toLocaleString('en-US') : `${Math.round(progress * 100)}%`}
            label={splits ? `primes up to ${PRIME_LIMIT.toLocaleString('en-US')} factored` : 'factoring…'}
          />
        </div>
        <DemoCallout tone={pure && !selectedClass ? 'emerald' : undefined}>
          {selectedClass ? (
            selectedClass.total === 0 ? (
              <>No prime up to {PRIME_LIMIT.toLocaleString('en-US')} is counted in the class p ≡ {selectedClass.residue} mod {modulus}.</>
            ) : (
              <>
                The class p ≡ {selectedClass.residue} mod {modulus} holds {selectedClass.total} primes:{' '}
                {describeMix(selectedClass)}. {selectedClass.pure ? 'One pattern only: this class is pure.' : 'More than one pattern: knowing the class does not tell you how the polynomial factors.'}
              </>
            )
          ) : !report ? (
            <>Factoring {name} modulo each prime up to {PRIME_LIMIT.toLocaleString('en-US')}…</>
          ) : pure ? (
            <>
              Modulo {modulus} every class is a single colour: how {name} factors modulo p depends only on p mod{' '}
              {modulus}. {LAWS[polyId]} The same holds at every multiple of {poly.modulus}, which is why the chart
              has a row of green bars.
            </>
          ) : poly.abelian ? (
            <>
              At m = {modulus}, {report.pureClasses} of the {report.classes.length} classes are pure. The Galois
              group {poly.group} is abelian, so some modulus sorts every class. The scan below finds it: tap a green
              bar.
            </>
          ) : (
            <>
              At m = {modulus}, {report.pureClasses} of the {report.classes.length} classes are pure.{' '}
              {scanDone && best ? `No modulus up to ${M_MAX} does better than ${percent(best.purity, 1)} (m = ${best.m}). ` : ''}
              The Galois group {poly.group} is not abelian, and it is a theorem that no modulus, however large, will
              sort every class.
            </>
          )}
        </DemoCallout>
        <Legend items={[...legend, { colour: INK.match, label: 'green ring or bar: pure' }]} />
        <DemoNote>
          Each pie is one residue class of units modulo m, placed at its position on the clock, and shows the mix
          of factorisation patterns among the primes up to {PRIME_LIMIT.toLocaleString('en-US')} in that class.
          Purity is the share of those primes lying in a class with a single pattern. Primes dividing m or the
          discriminant are left out. Point at a pie to read its contents; drag on the chart to move m. A finite
          sample can only show a modulus failing; that the abelian laws hold for every prime is a theorem.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
