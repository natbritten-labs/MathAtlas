'use client';

import React, { useMemo, useState } from 'react';
import { makeBoard } from '@/components/Geometry/shared/board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { addPoints, negate, samePoint, toFloat, type RPoint } from '@/lib/bsd/curve';
import { associativityCheck, randomTriple, seededRandom, sizeOf, smallPoints } from '@/lib/bsd/group-law';
import { INK, drawRealCurve, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { CURVE_37A, CURVE_389A, comboName, drawMarker, drawStep, pointText, Row, type GroupLawCurve } from './shared';

/**
 * The group axioms, each checked in exact arithmetic on three rational points the reader chooses:
 * the identity P + O = P, inverses P + (−P) = O, commutativity P + Q = Q + P (the same line), and
 * associativity (P + Q) + R = P + (Q + R), drawn as two different constructions that land on the
 * same point. A seeded "random triple" button and a batch of 100 keep the count of checks run.
 */

type Axiom = 'identity' | 'inverse' | 'commutativity' | 'associativity';
type Show = 'both' | 'left' | 'right';
type Triple = { P: RPoint; Q: RPoint; R: RPoint; names?: [string, string, string] };

const CURVES: GroupLawCurve[] = [CURVE_37A, CURVE_389A];
/** Within this demo only: the two orders of adding. */
const LEFT = '#60a5fa';
const RIGHT = '#86efac';
const CHIP_COUNT = 8;
const BATCH = 100;

const pt = (x: number | [number, number], y: number | [number, number]): RPoint => {
  const f = (v: number | [number, number]) => (typeof v === 'number' ? { num: BigInt(v), den: BigInt(1) } : { num: BigInt(v[0]), den: BigInt(v[1]) });
  return { x: f(x), y: f(y) };
};

/** Starting triples whose seven constructed points all stay on the picture, with a fraction for an answer. */
const START: Record<string, Triple> = {
  '37a1': { P: pt(-1, -1), Q: pt(2, -3), R: pt(0, 0) },
  '389a1': { P: pt(-1, 1), Q: pt(0, 0), R: pt(-2, -1) },
};

const generatorNames = (rank: number): [string, string] => (rank === 1 ? ['G', ''] : ['G₁', 'G₂']);

export function WhyItIsAGroup() {
  const [curveId, setCurveId] = useState(CURVE_37A.id);
  const cfg = CURVES.find((c) => c.id === curveId) ?? CURVE_37A;
  const E = cfg.E;
  const chips = useMemo(() => smallPoints(E, 30, 4).slice(0, CHIP_COUNT), [E]);
  const [triple, setTriple] = useState<Triple>(START[CURVE_37A.id]);
  const [axiom, setAxiom] = useState<Axiom>('associativity');
  const [show, setShow] = useState<Show>('both');
  const [checked, setChecked] = useState(1);
  const [allEqual, setAllEqual] = useState(true);
  const [seed, setSeed] = useState(1);
  const [batchNote, setBatchNote] = useState<string | null>(null);

  const { P, Q, R } = triple;
  const assoc = useMemo(() => associativityCheck(E, P, Q, R), [E, P, Q, R]);
  const checks = useMemo(() => {
    const PO = addPoints(E, P, null);
    const OP = addPoints(E, null, P);
    const minusP = negate(E, P);
    const inv = addPoints(E, P, minusP);
    const PQ = addPoints(E, P, Q);
    const QP = addPoints(E, Q, P);
    return {
      identity: { PO, OP, ok: samePoint(PO, P) && samePoint(OP, P) },
      inverse: { minusP, inv, ok: inv === null },
      commutativity: { PQ, QP, ok: samePoint(PQ, QP) },
    };
  }, [E, P, Q]);
  const ok = axiom === 'associativity' ? assoc.equal : checks[axiom].ok;

  const record = (equal: boolean, count = 1) => {
    setChecked((c) => c + count);
    if (!equal) setAllEqual(false);
  };

  const applyTriple = (next: Triple, ax: Axiom = axiom) => {
    setTriple(next);
    setBatchNote(null);
    record(allAxiomsHold(next, ax));
  };

  function allAxiomsHold(t: Triple, ax: Axiom): boolean {
    if (ax === 'associativity') return associativityCheck(E, t.P, t.Q, t.R).equal;
    if (ax === 'identity') return samePoint(addPoints(E, t.P, null), t.P);
    if (ax === 'inverse') return addPoints(E, t.P, negate(E, t.P)) === null;
    return samePoint(addPoints(E, t.P, t.Q), addPoints(E, t.Q, t.P));
  }

  const chooseCurve = (id: string) => {
    const next = CURVES.find((c) => c.id === id) ?? CURVE_37A;
    setCurveId(next.id);
    setTriple(START[next.id]);
    setBatchNote(null);
    setChecked((c) => c + 1);
  };

  const randomise = () => {
    const random = seededRandom(seed * 7919 + (curveId === '37a1' ? 1 : 2));
    setSeed((s) => s + 1);
    const { points, coefficients } = randomTriple(E, cfg.generators, random, 3);
    const names = generatorNames(cfg.generators.length);
    const label = (c: number[]) => comboName(c[0], c[1] ?? 0, names);
    applyTriple({ P: points[0], Q: points[1], R: points[2], names: [label(coefficients[0]), label(coefficients[1]), label(coefficients[2])] });
  };

  const batch = () => {
    const random = seededRandom(seed * 104729 + 17);
    setSeed((s) => s + 1);
    let equal = true;
    let maxDigits = 0;
    for (let i = 0; i < BATCH; i++) {
      const { points } = randomTriple(E, cfg.generators, random, 4);
      const c = associativityCheck(E, points[0], points[1], points[2]);
      if (!c.equal) equal = false;
      maxDigits = Math.max(maxDigits, sizeOf(c.left).digits, sizeOf(c.PQ).digits, sizeOf(c.QR).digits);
    }
    record(equal, BATCH);
    setBatchNote(
      `${BATCH} more random triples (coefficients up to 4 in size): (P + Q) + R = P + (Q + R) ${equal ? 'every time' : 'failed at least once'}. The longest x-coordinate along the way had ${maxDigits} digits.`,
    );
  };

  const pick = (key: 'P' | 'Q' | 'R', value: string) => {
    const point = value === 'O' ? null : chips[Number(value)];
    if (point === undefined) return;
    applyTriple({ ...triple, [key]: point, names: undefined });
  };
  const chipValue = (point: RPoint) => {
    if (point === null) return 'O';
    const i = chips.findIndex((c) => samePoint(c, point));
    return i < 0 ? '' : String(i);
  };
  const chipOptions = [{ value: 'O', label: 'O' }, ...chips.map((c, i) => ({ value: String(i), label: pointText(c) }))];

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, cfg.view);
      b.grid(1);
      b.axes(1);
      drawRealCurve(b, E, INK.curve);
      if (axiom === 'associativity') {
        const both = show === 'both';
        if (show !== 'right') {
          drawStep(b, E, P, Q, { colour: LEFT, sumColour: LEFT, sumName: 'P + Q' });
          drawStep(b, E, assoc.PQ, R, { colour: LEFT, sumName: both ? '(P + Q) + R = P + (Q + R)' : '(P + Q) + R' });
        }
        if (show !== 'left') {
          drawStep(b, E, Q, R, { colour: RIGHT, sumColour: RIGHT, sumName: 'Q + R' });
          drawStep(b, E, P, assoc.QR, { colour: RIGHT, sumName: both ? undefined : 'P + (Q + R)' });
        }
      } else if (axiom === 'identity') {
        drawStep(b, E, P, null, { colour: INK.chord, sumName: 'P + O = P', thirdName: '−P' });
      } else if (axiom === 'inverse') {
        drawStep(b, E, P, checks.inverse.minusP, { colour: INK.chord, sumName: 'P + (−P)' });
        const m = toFloat(checks.inverse.minusP);
        if (m) drawMarker(b, m, { colour: INK.point, name: '−P', dy: 14 });
      } else {
        drawStep(b, E, P, Q, { colour: LEFT, sumName: 'P + Q = Q + P' });
      }
      const used: [RPoint, string][] = axiom === 'associativity' ? [[P, 'P'], [Q, 'Q'], [R, 'R']] : axiom === 'commutativity' ? [[P, 'P'], [Q, 'Q']] : [[P, 'P']];
      for (const [T, name] of used) {
        const f = toFloat(T);
        if (f) drawMarker(b, f, { colour: INK.point, name, radius: 5.5 });
      }
      const atInfinity = used.filter(([T]) => T === null).map(([, n]) => n);
      if (atInfinity.length) b.text({ x: b.visible.xMin, y: b.visible.yMax }, `${atInfinity.join(', ')} = O, at infinity`, { colour: INK.text, dx: 10, dy: 14 });
    },
    [curveId, triple, axiom, show],
  );

  const name = (i: 0 | 1 | 2) => triple.names?.[i];

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        className="h-[380px] w-full"
        aria-label="An elliptic curve with the chosen points P, Q and R and the lines that add them, in two orders that land on the same point."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Curve"
            options={CURVES.map((c) => ({ value: c.id, label: `${c.name}: ${c.equation}` }))}
            value={curveId}
            onValueChange={chooseCurve}
          />
        </div>
        <OptionGroup<Axiom>
          aria-label="Axiom"
          options={[
            { value: 'identity', label: 'Identity' },
            { value: 'inverse', label: 'Inverses' },
            { value: 'commutativity', label: 'Commutativity' },
            { value: 'associativity', label: 'Associativity' },
          ]}
          value={axiom}
          onValueChange={(a) => {
            setAxiom(a);
            record(allAxiomsHold(triple, a));
          }}
        />
        {(['P', 'Q', 'R'] as const).map((key, i) =>
          key === 'R' && axiom !== 'associativity' ? null : key === 'Q' && (axiom === 'identity' || axiom === 'inverse') ? null : (
            <div key={key} className="flex flex-wrap items-center gap-2">
              <span className="w-5 text-sm font-semibold" style={{ color: INK.point }}>
                {key}
              </span>
              <OptionGroup
                aria-label={`Choose ${key}`}
                options={chipOptions}
                value={chipValue(triple[key])}
                onValueChange={(v) => pick(key, v)}
                itemClassName="font-mono text-xs"
              />
              {chipValue(triple[key]) === '' && (
                <span className="text-xs text-muted-foreground">
                  {name(i as 0 | 1 | 2) ? `${key} = ${name(i as 0 | 1 | 2)}, ` : ''}not in the list
                </span>
              )}
            </div>
          ),
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={randomise} primary>
            Random triple
          </ActionButton>
          <ActionButton onClick={batch}>Check {BATCH} random triples</ActionButton>
          {axiom === 'associativity' && (
            <OptionGroup<Show>
              aria-label="Which construction to draw"
              options={[
                { value: 'both', label: 'Both orders' },
                { value: 'left', label: '(P + Q) + R' },
                { value: 'right', label: 'P + (Q + R)' },
              ]}
              value={show}
              onValueChange={setShow}
            />
          )}
        </div>

        <div className="relative space-y-1.5 overflow-x-auto rounded-lg border border-border/60 p-3">
          {axiom === 'associativity' && (
            <>
              <Row name="P + Q" colour={LEFT}>{pointText(assoc.PQ, 60)}</Row>
              <Row name="(P + Q) + R" colour={LEFT}>{pointText(assoc.left, 60)}</Row>
              <Row name="Q + R" colour={RIGHT}>{pointText(assoc.QR, 60)}</Row>
              <Row name="P + (Q + R)" colour={RIGHT}>{pointText(assoc.right, 60)}</Row>
            </>
          )}
          {axiom === 'identity' && (
            <>
              <Row name="P">{pointText(P, 60)}</Row>
              <Row name="P + O">{pointText(checks.identity.PO, 60)}</Row>
              <Row name="O + P">{pointText(checks.identity.OP, 60)}</Row>
            </>
          )}
          {axiom === 'inverse' && (
            <>
              <Row name="P">{pointText(P, 60)}</Row>
              <Row name="−P (reflected)">{pointText(checks.inverse.minusP, 60)}</Row>
              <Row name="P + (−P)">{pointText(checks.inverse.inv, 60)}</Row>
            </>
          )}
          {axiom === 'commutativity' && (
            <>
              <Row name="P + Q">{pointText(checks.commutativity.PQ, 60)}</Row>
              <Row name="Q + P">{pointText(checks.commutativity.QP, 60)}</Row>
            </>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={ok ? 'equal' : 'different'} alarming={!ok} label="the two sides, digit for digit" />
          <DemoStat value={checked} label="checks run so far" />
          <DemoStat value={allEqual ? 'all equal' : 'not all'} alarming={!allEqual} label="every check so far" />
        </div>
        <DemoCallout>
          {axiom === 'associativity'
            ? 'Associativity is the one axiom the picture does not make obvious: the two orders use four different lines, yet land on the same point. Proving it takes either a long computation with the formulas or a theorem about cubics (Bézout’s theorem, or Cayley–Bacharach).'
            : axiom === 'commutativity'
              ? 'The line through P and Q is the line through Q and P, so commutativity is built into the construction.'
              : axiom === 'identity'
                ? 'The line through P and O is the vertical line through P. It meets the curve again at −P, and reflecting gives P back.'
                : 'P and its reflection −P lie on a vertical line, whose third point is O; reflecting O leaves O.'}
          {batchNote && <span className="mt-1 block">{batchNote}</span>}
        </DemoCallout>
        <Legend>
          <Key colour={INK.point}>P, Q, R</Key>
          {axiom === 'associativity' && <Key colour={LEFT}>lines of (P + Q) + R</Key>}
          {axiom === 'associativity' && <Key colour={RIGHT}>lines of P + (Q + R)</Key>}
          <Key colour={INK.sum}>the answer</Key>
        </Legend>
        <DemoNote>
          Hollow rings are third points before reflection, and dashed lines the reflections. Random triples are combinations of the
          generators with small whole-number coefficients, from a seeded generator. Every sum is computed exactly with fractions; a
          check passes only if both answers agree in every digit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
