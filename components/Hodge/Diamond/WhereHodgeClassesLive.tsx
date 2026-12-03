'use client';

import React, { useMemo, useState } from 'react';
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
import { MathText } from '@/components/shared/MathText';
import { buildVariety, hodgeRoom, K3_PICARD_FACTS, NAMED_VARIETIES, picardBound } from '@/lib/hodge/diamond-extras';
import { bettiNumbers } from '@/lib/hodge/hodge-numbers';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { DiamondView } from './DiamondView';
import { num } from './format';
import { SlotBar, rowGroups } from './SlotBar';
import { type PickerState, DEFAULT_PICKER, VarietyPicker, specOf } from './VarietyPicker';

/**
 * Where Hodge classes can live. A Hodge class is a rational class in H^{2p} that lies entirely in the
 * piece of type (p, p), so the rank of the Hodge classes is at most h^{p,p}, and the powers of the
 * hyperplane class guarantee at least one in every even degree. A K3 panel shows the Picard number ρ
 * filling the 20 middle slots of H², and a quintic panel shows a variety whose only classes are forced.
 */

type Tab = 'any' | 'k3' | 'quintic';

export function WhereHodgeClassesLive() {
  const [tab, setTab] = useState<Tab>('any');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          options={[
            { value: 'any' as Tab, label: 'Any variety' },
            { value: 'k3' as Tab, label: 'K3 surface: the Picard number' },
            { value: 'quintic' as Tab, label: 'Quintic threefold: forced classes' },
          ]}
          value={tab}
          onValueChange={setTab}
          aria-label="Which panel"
        />
      </DemoControls>
      {tab === 'any' && <AnyVarietyPanel />}
      {tab === 'k3' && <K3Panel />}
      {tab === 'quintic' && <QuinticPanel />}
    </DemoFrame>
  );
}

const TYPE_KEYS = (
  <>
    <Key colour={INK.holomorphic}>type (p, 0)</Key>
    <Key colour={INK.antiholomorphic}>type (0, q)</Key>
    <Key colour={INK.hodge}>type (p, p): room for Hodge classes</Key>
  </>
);

// ── Any variety ──────────────────────────────────────────────────────────────

const CUBIC_FOURFOLD: PickerState = { ...DEFAULT_PICKER, family: 'hypersurface', hyperDim: 4, hyperDegree: 3 };

function AnyVarietyPanel() {
  const [picker, setPicker] = useState<PickerState>(CUBIC_FOURFOLD);
  const variety = useMemo(() => buildVariety(specOf(picker)), [picker]);
  const h = variety.diamond;
  const n = h.length - 1;
  const [pChoice, setP] = useState(2);
  const p = Math.min(pChoice, n);
  const room = hodgeRoom(h, p);
  const k = 2 * p;
  const groups = rowGroups(h, k);
  const others = room ? room.b - room.hpp : 0;

  return (
    <>
      <DemoControls className="border-b border-t-0">
        <VarietyPicker state={picker} onChange={setPicker} />
        <LabeledSlider
          label="Even degree 2p"
          value={p}
          displayValue={`2p = ${k}  (p = ${p})`}
          min={0}
          max={n}
          onValueChange={setP}
          tone="amber"
        />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
        <DiamondView
          h={h}
          litColumn
          litRow={k}
          active={{ p, q: p }}
          mirrors={false}
          ariaLabel={`The Hodge diamond of the ${variety.name.replace(/\^/g, ' ')} with the middle column lit and row ${k} highlighted.`}
        />
        <div className="space-y-3">
          <div className="text-sm font-semibold text-foreground">
            <MathText>{`H^${k} of the ${variety.name}, slot by slot`}</MathText>
          </div>
          <SlotBar
            groups={groups}
            filled={1}
            ariaLabel={`H${k} has ${room?.b ?? 0} slots: ${groups.map((g) => `${g.count} of type (${g.p}, ${g.q})`).join(', ')}. One middle slot is filled: a power of the hyperplane class.`}
          />
          <Legend>
            {TYPE_KEYS}
            <Key colour={INK.hodge}>filled: the forced class, always present</Key>
          </Legend>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(room?.b)} label={`b_${k}, the dimension of H^${k}`} />
          <DemoStat value={num(room?.hpp)} label={`h^{${p},${p}}: room for Hodge classes`} tone="amber" />
          <DemoStat value={num(others)} label="slots of other types, never Hodge" />
          <DemoStat value={room ? `1 to ${num(room.hpp)}` : '—'} label="possible rank of the Hodge classes" tone="amber" />
        </div>
        <DemoCallout tone="amber">
          <MathText>
            {room
              ? `A Hodge class in degree ${k} is a rational class in H^${k} (dimension ${room.b}) that lies entirely in the type (${p}, ${p}) part (dimension ${room.hpp}). So there are at most ${room.hpp} independent ones, and the ${others} other slots can never hold one. ${forcedSentence(p, n)}`
              : 'Choose a degree inside the diamond.'}
          </MathText>
        </DemoCallout>
        <DemoNote>
          {`The bar counts complex dimensions of each type; the rational classes are a lattice of rank b_${k} spread across all of them. Being in H^{${p},${p}} is a rare coincidence for a rational class, so the true rank is usually far below h^{${p},${p}}, except where something forces it (the cubic surface’s seven curve classes fill all seven slots).`}
        </DemoNote>
      </DemoControls>
    </>
  );
}

function forcedSentence(p: number, n: number): string {
  if (p === 0) return 'In degree 0 the class of the whole variety is always there: the forced class.';
  if (p === n) return 'In the top degree the class of a point is always there: the forced class.';
  return `At least one is always there: h^${p}, the class of ${p === 1 ? 'a hyperplane section' : `${p} hyperplane sections meeting`}, which is the class of a subvariety.`;
}

// ── K3 ───────────────────────────────────────────────────────────────────────

function K3Panel() {
  const h = NAMED_VARIETIES.k3.diamond;
  const bound = picardBound(h) ?? 20;
  const b2 = bettiNumbers(h)[2];
  const [rho, setRho] = useState(1);
  const fact = K3_PICARD_FACTS.find((f) => f.rho === rho);
  const groups = rowGroups(h, 2);

  return (
    <>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-center">
        <DiamondView
          h={h}
          litColumn
          litRow={2}
          active={{ p: 1, q: 1 }}
          mirrors={false}
          ariaLabel="The Hodge diamond of a K3 surface, with the middle row 1, 20, 1 highlighted."
        />
        <div className="space-y-3">
          <div className="text-sm font-semibold text-foreground">
            H<sup>2</sup> of a K3 surface: 22 slots, ρ of them curve classes
          </div>
          <SlotBar
            groups={groups}
            filled={rho}
            height={78}
            onPickSlot={(count) => setRho(Math.max(1, Math.min(bound, count)))}
            ariaLabel={`H2 of a K3 surface: 1 slot of type (2, 0), 20 of type (1, 1) with ${rho} filled, 1 of type (0, 2).`}
          />
          <Legend>
            {TYPE_KEYS}
            <Key colour={INK.hodge}>filled: Hodge classes, all classes of curves (Lefschetz)</Key>
          </Legend>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Picard number ρ (or tap a gold slot)"
          value={rho}
          min={1}
          max={bound}
          onValueChange={setRho}
          tone="amber"
        />
        <div className="flex flex-wrap gap-2">
          {K3_PICARD_FACTS.map((f) => (
            <ActionButton key={f.rho} onClick={() => setRho(f.rho)} primary={rho === f.rho} tone="amber">
              ρ = {f.rho}: {f.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(b2)} label="b_2" />
          <DemoStat value={num(bound)} label="h^{1,1}, the most ρ can be" tone="amber" />
          <DemoStat value={num(rho)} label="ρ: independent curve classes" tone="amber" />
          <DemoStat value={num(b2 - rho)} label="b_2 − ρ: classes no curve traces" />
        </div>
        <DemoCallout tone="amber">
          {fact ? (
            <>
              <strong>{fact.name}.</strong> {fact.note}
            </>
          ) : (
            <>
              K3 surfaces with ρ = {rho} exist: every value from 1 to 20 occurs. They come in special families of dimension 20 − ρ ={' '}
              {20 - rho}, so the more curve classes, the rarer the surface. The two marked values are named examples.
            </>
          )}{' '}
          The slots of type (2, 0) and (0, 2) can never be filled, so ρ ≤ 20 &lt; 22.
        </DemoCallout>
        <DemoNote>
          Every Hodge class in H<sup>2</sup> is a combination of curve classes: Lefschetz’s (1, 1) theorem, the case of the conjecture
          proved in 1924. So on a K3 surface ρ counts curves and Hodge classes at once.
        </DemoNote>
      </DemoControls>
    </>
  );
}

// ── Quintic ──────────────────────────────────────────────────────────────────

const QUINTIC_FORCED = [
  'the whole threefold',
  'h, a hyperplane section (a surface)',
  'h², two hyperplane sections meeting in a curve',
  'h³, three hyperplanes meeting in 5 points (the degree)',
];

function QuinticPanel() {
  const h = NAMED_VARIETIES.quinticThreefold.diamond;
  const betti = bettiNumbers(h);
  const [k, setK] = useState(2);
  const odd = k % 2 === 1;
  const p = k / 2;

  return (
    <>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
        <DiamondView
          h={h}
          litColumn
          litRow={k}
          active={odd ? null : { p, q: p }}
          mirrors={false}
          ariaLabel={`The Hodge diamond of the quintic threefold, with row ${k} highlighted.`}
        />
        <div className="space-y-2">
          {betti.map((b, degree) => (
            <button
              key={degree}
              type="button"
              onClick={() => setK(degree)}
              className={`block w-full rounded-md border px-2 py-1 text-left ${degree === k ? 'border-primary' : 'border-transparent'}`}
              aria-label={`Show degree ${degree}`}
            >
              <div className="mb-0.5 flex justify-between text-xs text-muted-foreground">
                <span>
                  H<sup>{degree}</sup>: {b} {b === 1 ? 'slot' : 'slots'}
                </span>
                <span style={{ color: degree % 2 === 0 ? INK.hodge : INK.muted }}>
                  {degree % 2 === 0 ? `forced: ${QUINTIC_FORCED[degree / 2].split(',')[0]}` : 'odd: no Hodge classes'}
                </span>
              </div>
              <SlotBar
                groups={rowGroups(h, degree)}
                filled={degree % 2 === 0 ? 1 : 0}
                height={50}
                ariaLabel={`H${degree} of the quintic threefold: ${b} slots.`}
              />
            </button>
          ))}
        </div>
      </div>
      <DemoControls>
        <Legend>{TYPE_KEYS}</Legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(betti[2])} label="b_2" />
          <DemoStat value={num(betti[3])} label="b_3 = 1 + 101 + 101 + 1" />
          <DemoStat value={num(betti[4])} label="b_4" />
          <DemoStat value={num(h[2][1])} label="h^{2,1}" />
        </div>
        <DemoCallout tone="amber">
          {odd ? (
            <MathText>{`H^3 has ${betti[3]} slots, but an odd degree has no type (p, p), so no Hodge class can live there, however rich it is.`}</MathText>
          ) : (
            <MathText>{`H^${k} has exactly ${betti[k]} slot, of type (${p}, ${p}), and it holds ${QUINTIC_FORCED[p]}. With b_${k} = 1 there is no room for anything else: every Hodge class is a multiple of this one, which is the class of a subvariety.`}</MathText>
          )}
        </DemoCallout>
        <DemoNote>
          {`Tap a degree in the list to light up its row. The powers of the hyperplane class, 1, h, h², h³, are Hodge classes on every projective variety, so the middle column is never empty. For the quintic they are everything, so the conjecture holds for it with nothing left to prove; the interesting cases are varieties whose middle column has room to spare.`}
        </DemoNote>
      </DemoControls>
    </>
  );
}

