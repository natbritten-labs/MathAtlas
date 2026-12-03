'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { addPoints, multiply, toFloat, type Curve, type RPoint } from '@/lib/bsd/curve';
import { equationString } from '@/lib/bsd/catalogue';
import { formatQ } from '@/lib/bsd/rational';
import { FAMILIES, familyMembers, groupName, mazurGroups, torsionGenerators, type FamilyMember, type MazurGroup } from '@/lib/bsd/torsion-families';
import { cn } from '@/lib/utils';
import { INK, MONO, disc, drawCurve, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { drawCurveWindow, formatPoint, type Window } from '../Generators/plot';
import { fitWindow, pointKey } from './shared';

/**
 * Mazur's fifteen: one tile for each torsion group that can occur over ℚ, and a greyed sixteenth
 * for ℤ/11, which never does. Each tile opens Kubert's family for that group; the slider moves
 * through members, and the torsion of each is computed afresh by Nagell–Lutz and drawn.
 */

/** The second generator of ℤ/2 × ℤ/2m and its coset, in a colour of their own. */
const SECOND = '#f472b6';

const GROUPS = mazurGroups();

export function MazursFifteen() {
  const [groupId, setGroupId] = useState<string>('7');
  const [index, setIndex] = useState(0);
  const family = FAMILIES.find((f) => f.id === groupId) ?? null;
  const members = useMemo(() => (family ? familyMembers(family) : []), [family]);
  const member = members[Math.min(index, members.length - 1)] ?? null;

  const choose = (id: string) => {
    setGroupId(id);
    setIndex(0);
  };

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8" role="group" aria-label="Torsion groups">
          {GROUPS.map((g) => (
            <Tile key={g.id} group={g} selected={g.id === groupId} onClick={() => choose(g.id)} />
          ))}
          <button
            type="button"
            onClick={() => choose('11')}
            aria-pressed={groupId === '11'}
            className={cn(
              'rounded-md border border-dashed px-1 py-1.5 text-center text-xs text-muted-foreground opacity-60 transition',
              groupId === '11' && 'opacity-100 ring-2 ring-rose-400/60',
            )}
          >
            <div className="font-semibold line-through">ℤ/11</div>
            <div className="text-[10px]">never</div>
          </button>
        </div>
        {member && members.length > 1 && (
          <LabeledSlider
            label="Parameter t"
            value={Math.min(index, members.length - 1)}
            min={0}
            max={members.length - 1}
            step={1}
            displayValue={`t = ${formatQ(member.t)}`}
            onValueChange={(v) => setIndex(Math.round(v))}
            aria-label="Parameter t of the family"
          />
        )}
      </DemoControls>
      {family && member ? (
        <FamilyView member={member} formula={family.formula} factors={family.factors} count={members.length} />
      ) : (
        <NeverView />
      )}
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the real curve</Key>
          <Key colour={INK.torsion}>multiples of the generator of largest order</Key>
          <Key colour={SECOND}>a second generator of order 2, and its translates</Key>
        </Legend>
        <DemoNote>
          Formulas written with b and c give the Tate normal form y² + (1 − c)xy − by = x³ − bx², on which (0, 0) is a point of the family’s
          order; fractions are cleared by (x, y) ↦ (x/u², y/u³), which multiplies each aᵢ by uⁱ. The slider runs through small values of t;
          values where the curve is singular, or where the torsion is larger than the family guarantees, are left out. The torsion shown is
          computed from the equation each time, not read from the family.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Tile({ group, selected, onClick }: { group: MazurGroup; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'rounded-md border px-1 py-1.5 text-center text-xs transition hover:border-primary/60',
        selected ? 'border-primary bg-primary text-primary-foreground' : 'bg-background text-foreground',
      )}
    >
      <div className="font-semibold">{group.factors.length === 0 ? 'trivial' : groupName(group.factors)}</div>
      <div className={cn('text-[10px]', selected ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
        {group.order} point{group.order === 1 ? '' : 's'}
      </div>
    </button>
  );
}

function NeverView() {
  return (
    <div className="p-4">
      <DemoCallout tone="rose">
        No elliptic curve over ℚ has a rational point of order 11, nor of order 13, 14, 15, 16 or any order above 12, and no group other than
        the fifteen above occurs. That is Mazur’s theorem (1977). A curve with a point of order 11 would give a rational point of the modular curve X₁(11) that
        is not a cusp; but X₁(11) has genus 1 and just five rational points, all of them cusps.
      </DemoCallout>
    </div>
  );
}

function FamilyView({ member, formula, factors, count }: { member: FamilyMember; formula: string; factors: number[]; count: number }) {
  const E = member.curve;
  const gens = useMemo(() => torsionGenerators(E, member.torsion), [E, member.torsion]);
  const view = useMemo(() => fitWindow(E, member.torsion.map((t) => t.point)), [E, member.torsion]);
  const finite = member.torsion.filter((t) => t.point !== null);
  return (
    <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
      <FamilyCanvas E={E} view={view} gens={gens} member={member} />
      <div className="space-y-3">
        <div className="text-sm">
          <div className="break-words font-semibold text-foreground">{equationString(E)}</div>
          <div className="text-xs text-muted-foreground">
            Kubert’s family for {groupName(factors)}: {formula}, at t = {formatQ(member.t)}
            {member.u !== BigInt(1) ? `, scaled by u = ${member.u}` : ''} ({count} values of t offered)
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={groupName(member.structure)} label="torsion group, computed" tone="violet" />
          <DemoStat value={member.torsion.length} label="torsion points, O included" tone="violet" />
          <DemoStat value={`t = ${formatQ(member.t)}`} label="parameter" />
          <DemoStat value={member.matches ? 'matches' : 'differs'} label={`computed group against ${groupName(factors)}`} tone={member.matches ? 'emerald' : 'rose'} />
        </div>
        <div className="relative max-h-[200px] overflow-auto rounded-lg border">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <tbody>
              <tr className="border-b border-border/50">
                <td className="px-2 py-1" style={{ color: INK.torsion }}>
                  O (at infinity)
                </td>
                <td className="px-2 py-1 text-right">order 1</td>
              </tr>
              {finite.map((t) => (
                <tr key={pointKey(t.point)} className="border-t border-border/50">
                  <td className="break-all px-2 py-1" style={{ color: INK.torsion }}>
                    {formatPoint(t.point)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-1 text-right">order {t.order}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function FamilyCanvas({ E, view, gens, member }: { E: Curve; view: Window; gens: RPoint[]; member: FamilyMember }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = drawCurveWindow(ctx, width, height, E, view, width < 480);
      if (gens.length === 0) {
        label(ctx, 'trivial torsion: the only point of finite order is O', plot.left + 8, plot.top + 14, INK.dim);
        return;
      }
      const G = gens[0];
      const n = member.structure[member.structure.length - 1];
      const cycle: RPoint[] = [];
      for (let k = 1; k < n; k++) cycle.push(multiply(E, k, G));
      const coset: RPoint[] = gens[1] ? [gens[1], ...cycle.map((P) => addPoints(E, P, gens[1]))] : [];
      const polygon = (pts: RPoint[], colour: string) => {
        const fl = pts.map(toFloat).filter((f): f is { x: number; y: number } => f !== null);
        if (fl.length < 2) return;
        ctx.save();
        ctx.globalAlpha = 0.45;
        drawCurve(ctx, plot, [...fl, fl[0]].map((f) => [f.x, f.y] as [number, number]), colour, 1.5);
        ctx.restore();
      };
      polygon(cycle, INK.torsion);
      polygon(coset, SECOND);
      const mark = (P: RPoint, colour: string, text: string) => {
        const f = toFloat(P);
        if (!f) return;
        const x = plot.x(f.x);
        const y = plot.y(f.y);
        disc(ctx, x, y, 4.5, colour);
        label(ctx, text, x + 7, y - 9, colour, 'left', MONO);
      };
      cycle.forEach((P, i) => mark(P, INK.torsion, i === 0 ? 'G' : `${i + 1}G`));
      coset.forEach((P, i) => mark(P, SECOND, i === 0 ? 'H' : `H+${i === 1 ? '' : i}G`));
      label(ctx, `${member.torsion.length} torsion points (O at infinity)`, plot.left + 8, plot.top + 14, INK.dim);
    },
    [E, view, gens, member],
  );
  return (
    <canvas
      ref={ref}
      className="h-[360px] w-full rounded-lg"
      aria-label={`The real curve ${equationString(E)} with its ${member.torsion.length - 1} finite torsion points, the multiples of one generator joined in order.`}
    />
  );
}
