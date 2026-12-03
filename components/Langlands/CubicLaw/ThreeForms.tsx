'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { isPrime, primesUpTo } from '@/lib/langlands/arith';
import {
  FORMS,
  type PrimeCase,
  type PrimeClassification,
  type QuadraticForm,
  classifyPrime,
  comparisonRow,
  ellipseExtent,
  evalForm,
  representations,
  thetaIdentityRows,
} from '@/lib/langlands/cubic-law';
import { INK, MONO, disc, label, pointerPos, splitColour, useCanvas } from '../shared/canvas';
import { formatSigned } from './format';

/**
 * The classical reason behind the law. A prime is sorted in two steps — is
 * −23 a square modulo p, and if so, which quadratic form of discriminant −23
 * represents p — and the answer predicts the roots of the cubic. The canvas
 * shows the level set Q(x, y) = p on the integer lattice.
 */

const PRIME_LIMIT = 500;
const TABLE_ROWS = 60;
const CANVAS_HEIGHT = 340;

type FormId = QuadraticForm['id'];

const CASE_TEXT: Record<PrimeCase, string> = {
  principal: 'three roots',
  inert: 'one root',
  nonprincipal: 'no roots',
  ramified: 'ramified',
};

function caseColour(c: PrimeClassification): string {
  return c.kind === 'ramified' ? INK.bad : splitColour(c.predictedDegrees);
}

interface View {
  s: number;
  cx: number;
  cy: number;
}

function viewFor(form: QuadraticForm, p: number, width: number, height: number): View {
  const ext = ellipseExtent(form, p);
  const s = Math.min((width - 24) / (2 * (ext.x + 1.5)), (height - 56) / (2 * (ext.y + 1.5)), 56);
  return { s, cx: width / 2, cy: height / 2 + 10 };
}

function pair([x, y]: readonly [number, number]): string {
  return `(${formatSigned(x)}, ${formatSigned(y)})`;
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

export function ThreeForms() {
  const [p, setP] = useState(59);
  const [formId, setFormId] = useState<FormId>('Q1');
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [primesOnly, setPrimesOnly] = useState(false);

  const primes = useMemo(() => primesUpTo(PRIME_LIMIT), []);
  const classes = useMemo(() => primes.map(classifyPrime), [primes]);
  const tableRows = useMemo(() => thetaIdentityRows(TABLE_ROWS), []);
  const form = FORMS.find((f) => f.id === formId) ?? FORMS[0];

  const index = primes.indexOf(p);
  const c = classes[index];
  const actual = useMemo(() => comparisonRow(p), [p]);
  const reps = useMemo(() => representations(form, p), [form, p]);
  const predictionHolds = c.predictedRoots === actual.rootCount && c.predictedA === actual.a;

  // a square root of −23 modulo p, when there is one
  const squareRoot = useMemo(() => {
    for (let s = 0; s < p; s++) if ((s * s + 23) % p === 0) return s;
    return null;
  }, [p]);

  const counts = useMemo(() => {
    const t = { principal: 0, inert: 0, nonprincipal: 0, ramified: 0 };
    for (const k of classes) t[k.kind]++;
    return t;
  }, [classes]);
  const firstSplit = useMemo(() => classes.filter((k) => k.kind === 'principal').slice(0, 5).map((k) => k.p), [classes]);
  const tableAgree = tableRows.filter((r) => r.agree).length;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const { s, cx, cy } = viewFor(form, p, width, height);
      const px = (x: number) => cx + x * s;
      const py = (y: number) => cy - y * s;

      // axes
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.stroke();

      // the lattice: violet inside the ellipse, grey outside
      const xMax = Math.ceil(cx / s);
      const yMax = Math.ceil(Math.max(cy, height - cy) / s);
      for (let y = -yMax; y <= yMax; y++) {
        for (let x = -xMax; x <= xMax; x++) {
          const v = evalForm(form, x, y);
          if (v === p) continue;
          disc(ctx, px(x), py(y), v < p ? Math.min(2.2, s * 0.16) : Math.min(1.6, s * 0.12),
            v < p ? 'rgba(167, 139, 250, 0.6)' : 'rgba(148, 163, 184, 0.3)');
        }
      }

      // the level set Q(x, y) = p
      ctx.save();
      ctx.strokeStyle = reps.length ? INK.galois : INK.truth;
      ctx.globalAlpha = reps.length ? 0.95 : 0.6;
      ctx.lineWidth = 2;
      ctx.setLineDash(reps.length ? [] : [6, 5]);
      ctx.beginPath();
      for (let i = 0; i <= 240; i++) {
        const t = (i / 240) * 2 * Math.PI;
        const r = Math.sqrt(p / evalForm(form, Math.cos(t), Math.sin(t)));
        const X = px(r * Math.cos(t));
        const Y = py(r * Math.sin(t));
        if (i === 0) ctx.moveTo(X, Y);
        else ctx.lineTo(X, Y);
      }
      ctx.stroke();
      ctx.restore();

      // lattice points exactly on it
      for (const [x, y] of reps) {
        ctx.save();
        ctx.shadowColor = INK.galois;
        ctx.shadowBlur = 12;
        disc(ctx, px(x), py(y), 6, INK.galois);
        ctx.restore();
        disc(ctx, px(x), py(y), 2.5, '#1c1300');
        const right = x >= 0;
        label(ctx, pair([x, y]), px(x) + (right ? 10 : -10), py(y) + (y >= 0 ? -12 : 12), INK.galois, right ? 'left' : 'right', MONO);
      }

      // hovered lattice point
      if (hover) {
        const [hx, hy] = hover;
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px(hx), py(hy), 8, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, `${form.name}${pair(hover)} = ${evalForm(form, hx, hy)}`, 12, height - 14, INK.accent, 'left', MONO);
      }

      label(ctx, `${form.name}(x, y) = ${form.formula} = ${p}`, 12, 16, INK.text, 'left', MONO);
      label(
        ctx,
        reps.length
          ? `${reps.length} lattice ${plural(reps.length, 'point', 'points')} on the ellipse`
          : 'the ellipse misses every lattice point',
        12,
        34,
        reps.length ? INK.galois : INK.dim,
      );
    },
    [form, p, reps, hover],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [mx, my] = pointerPos(e);
    const { s, cx, cy } = viewFor(form, p, e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const x = Math.round((mx - cx) / s);
    const y = Math.round((cy - my) / s);
    setHover((h) => (h && h[0] === x && h[1] === y ? h : [x, y]));
  };

  const go = (i: number) => setP(primes[Math.max(0, Math.min(primes.length - 1, i))]);
  const nextSplit = () => {
    for (let k = 1; k <= classes.length; k++) {
      const j = (index + k) % classes.length;
      if (classes[j].kind === 'principal') {
        setP(primes[j]);
        setFormId('Q1');
        return;
      }
    }
  };

  const shownRows = primesOnly ? tableRows.filter((r) => isPrime(r.n)) : tableRows;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair"
        style={{ height: CANVAS_HEIGHT }}
        aria-label={`Integer lattice with the ellipse ${form.formula} = ${p}; ${reps.length} lattice points lie on it`}
        onPointerDown={onPointer}
        onPointerMove={onPointer}
        onPointerLeave={() => setHover(null)}
      />

      {/* every prime below 500, coloured by its case */}
      <div className="max-h-36 overflow-y-auto border-t p-3" style={{ background: INK.background }}>
        <div className="flex flex-wrap gap-1" role="group" aria-label={`Primes below ${PRIME_LIMIT}, coloured by case`}>
          {classes.map((k) => {
            const active = k.p === p;
            return (
              <button
                key={k.p}
                type="button"
                onClick={() => setP(k.p)}
                aria-pressed={active}
                title={`${k.p}: ${CASE_TEXT[k.kind]}`}
                className="h-6 min-w-7 rounded px-1 font-mono text-[10px] font-semibold leading-none outline-none focus-visible:ring-2 focus-visible:ring-white"
                style={{
                  background: caseColour(k),
                  color: k.kind === 'nonprincipal' ? '#e2e8f0' : '#06121c',
                  boxShadow: active ? `0 0 0 2px ${INK.background}, 0 0 0 4px ${INK.accent}` : undefined,
                }}
              >
                {k.p}
              </button>
            );
          })}
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={() => go(index - 1)} disabled={index <= 0}>
            Previous prime
          </ActionButton>
          <ActionButton primary onClick={() => go(index + 1)} disabled={index >= primes.length - 1}>
            Next prime
          </ActionButton>
          <ActionButton onClick={nextSplit}>Next prime with three roots</ActionButton>
          <OptionGroup<FormId>
            aria-label="Quadratic form"
            value={formId}
            onValueChange={setFormId}
            options={FORMS.map((f) => ({ value: f.id, label: `${f.name} = ${f.formula}` }))}
          />
        </div>

        <div className="space-y-2 rounded-lg border p-3 text-sm">
          <div className="font-semibold">Sorting p = {p} in two steps</div>
          <div>
            <span className="font-semibold text-muted-foreground">Step 1.</span> Is −23 a square modulo {p}?{' '}
            {c.kind === 'ramified' ? (
              <>−23 ≡ 0 (mod 23): this is the ramified prime, the one exception.</>
            ) : c.symbol === 1 ? (
              <>
                <strong>Yes</strong>
                {squareRoot !== null && p > 2 && (
                  <>
                    : {squareRoot}² = {squareRoot * squareRoot} ≡ −23 (mod {p})
                  </>
                )}
                . Equivalently, {p} ≡ {c.residue} (mod 23), and {c.residue} is a square modulo 23.
              </>
            ) : (
              <>
                <strong>No.</strong> Equivalently, {p} ≡ {c.residue} (mod 23), and {c.residue} is not a square modulo
                23. That settles it: exactly one root, a({p}) = 0, and no form represents {p}.
              </>
            )}
          </div>
          {c.symbol !== -1 && (
            <div>
              <span className="font-semibold text-muted-foreground">Step 2.</span> Which form takes the value {p}?{' '}
              Q₁: {c.byQ1.length ? <strong>{c.byQ1.map(pair).join(', ')}</strong> : 'no solutions'}. Q₂:{' '}
              {c.byQ2.length ? <strong>{c.byQ2.map(pair).join(', ')}</strong> : 'no solutions'}.{' '}
              {c.kind === 'principal' && <>Q₁ represents {p}: three roots, a({p}) = 2.</>}
              {c.kind === 'nonprincipal' && <>Q₂ represents {p}: no roots, a({p}) = −1.</>}
              {c.kind === 'ramified' && <>Q₁ represents 23, but the two-step rule is only claimed away from 23.</>}
            </div>
          )}
        </div>

        <DemoCallout tone={c.kind === 'ramified' ? 'rose' : predictionHolds ? 'emerald' : 'rose'}>
          {c.kind === 'ramified' ? (
            <>
              At 23 the cubic has a repeated root: {actual.rootCount} distinct roots ({(actual.roots ?? []).join(', ')}
              ), and a(23) = {formatSigned(actual.a)}.
            </>
          ) : (
            <>
              The forms predict {CASE_TEXT[c.kind]} and a({p}) = {formatSigned(c.predictedA)}. Computed directly:{' '}
              {actual.rootCount === 0
                ? 'x³ − x − 1 has no roots'
                : `x³ − x − 1 has ${plural(actual.rootCount, 'the root', 'roots')} ${(actual.roots ?? []).join(', ')}`}{' '}
              modulo {p}, and the product gives a({p}) = {formatSigned(actual.a)}.{' '}
              {predictionHolds ? 'All three agree.' : 'They disagree.'}
            </>
          )}
        </DemoCallout>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={counts.inert} label={`primes below ${PRIME_LIMIT} with one root (−23 not a square)`} tone="cyan" />
          <DemoStat value={counts.nonprincipal} label="with no roots (Q₂ represents p)" />
          <DemoStat value={counts.principal} label="with three roots (Q₁ represents p)" tone="emerald" />
          <DemoStat value={firstSplit.join(', ')} label="first primes with three roots" tone="emerald" />
        </div>

        {/* the theta identity, checked live */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold">
              The product is ½(θ₁ − θ₂): {tableAgree} of {tableRows.length} coefficients agree
            </div>
            <ToggleButton pressed={primesOnly} onPressedChange={setPrimesOnly}>
              Only prime n
            </ToggleButton>
          </div>
          <div className="max-h-64 overflow-auto rounded-lg border">
            <table className="w-full min-w-[420px] border-collapse text-center font-mono text-xs">
              <thead className="sticky top-0 bg-card">
                <tr className="border-b text-muted-foreground">
                  <th className="px-2 py-1.5 font-medium">n</th>
                  <th className="px-2 py-1.5 font-medium">
                    r<sub>1</sub>(n)
                  </th>
                  <th className="px-2 py-1.5 font-medium">
                    r<sub>2</sub>(n)
                  </th>
                  <th className="px-2 py-1.5 font-medium">
                    (r<sub>1</sub> − r<sub>2</sub>)/2
                  </th>
                  <th className="px-2 py-1.5 font-medium">a(n)</th>
                  <th className="px-2 py-1.5 font-medium">agree</th>
                </tr>
              </thead>
              <tbody>
                {shownRows.map((r) => (
                  <tr
                    key={r.n}
                    className={r.n === p ? 'border-b bg-primary/15' : 'border-b border-border/50'}
                  >
                    <td className={isPrime(r.n) ? 'px-2 py-1 font-bold text-foreground' : 'px-2 py-1 text-muted-foreground'}>
                      {r.n}
                    </td>
                    <td className="px-2 py-1">{r.r1}</td>
                    <td className="px-2 py-1">{r.r2}</td>
                    <td className="px-2 py-1" style={{ color: INK.galois }}>
                      {formatSigned(r.half)}
                    </td>
                    <td className="px-2 py-1" style={{ color: INK.automorphic }}>
                      {formatSigned(r.a)}
                    </td>
                    <td className="px-2 py-1" style={{ color: r.agree ? INK.match : INK.bad }}>
                      {r.agree ? '✓' : '✗'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <DemoNote>
          The canvas shows the whole-number points (x, y) and the ellipse where the chosen form equals p; amber dots
          are points exactly on it, violet dots lie inside. Move over the lattice to read the form’s value at any
          point. In the strip, emerald primes have three roots, sky one, grey none, and rose is 23. In the table
          r<sub>1</sub>(n) and r<sub>2</sub>(n) count the points with Q₁ = n and Q₂ = n, found by listing lattice
          points; a(n) comes from multiplying out the product. Q₃ is the mirror image of Q₂ and takes the same
          values.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
