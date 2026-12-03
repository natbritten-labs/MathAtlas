'use client';

import React, { useMemo, useState } from 'react';
import { MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { setColumnEntry, spectrum, steadyState, type Spectrum } from '@/lib/linear-algebra/markov';
import { fmtComplex } from '@/components/LinearAlgebra/Eigen/common';
import { small } from './format';
import { PourPanel } from './PourPanel';
import { WalkPanel } from './WalkPanel';
import { STATE_INK, STATES, WEATHER_PRESETS } from './weather';

/**
 * Weather that remembers one day. A three-state chain (sunny, cloudy, rainy): column j of M is
 * tomorrow’s weather after a day of type j. In the fluid view probability is poured between three
 * tanks by the matrix, one day per step, and a chart shows the three probabilities settling on the
 * steady state π, the eigenvector of M for the eigenvalue 1, from whichever tank the reader starts.
 * In the walk view a single day hops between the states at random and the fraction of days spent
 * in each state approaches the same π.
 */

type Mode = 'pour' | 'walk';

function explain(pi: number[] | null, sp: Spectrum | null): string {
  if (!pi) {
    return 'No single steady state: the chain has two or more groups of states it can never leave, so where the probability ends up depends on where it starts.';
  }
  if (!sp) return 'The eigenvalues could not be computed for this matrix.';
  if (sp.second >= 1) {
    return 'Another eigenvalue has size exactly 1, so the probability goes round and round instead of settling. A steady state π exists (pour it into the tanks and it stays), but starting anywhere else you never reach it.';
  }
  const ten = Math.pow(sp.second, 10);
  if (sp.second < 1e-9) return 'Every other eigenvalue is 0, so the chain forgets where it started after a single day.';
  return `|λ₂| = ${fmt(sp.second, 3)}, so each day the distance to the steady state shrinks by about that factor: after 10 days it is about |λ₂|¹⁰ ≈ ${small(ten, 3)} of what it was.`;
}

export function WeatherChain() {
  const [m, setM] = useState<Matrix>(WEATHER_PRESETS[0].m);
  const [preset, setPreset] = useState('changeable');
  const [start, setStart] = useState(1);
  const [mode, setMode] = useState<Mode>('pour');
  const [edit, setEdit] = useState(0);

  const pi = useMemo(() => steadyState(m), [m]);
  const sp = useMemo(() => spectrum(m), [m]);

  const setEntry = (i: number, v: number) => {
    const column = setColumnEntry(
      m.map((row) => row[edit]),
      i,
      v,
    );
    setPreset('');
    setM(m.map((row, r) => row.map((x, c) => (c === edit ? column[r] : x))));
  };

  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border/50 p-3">
        <OptionGroup<Mode>
          aria-label="What to show"
          options={[
            { value: 'pour', label: 'Probability as fluid' },
            { value: 'walk', label: 'One day at a time' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Start:</span>
          <OptionGroup<number>
            aria-label="The weather on day 0"
            options={STATES.map((s, i) => ({ value: i, label: s }))}
            value={start}
            onValueChange={setStart}
          />
        </div>
      </div>
      {mode === 'pour' ? <PourPanel m={m} start={start} pi={pi} highlight={edit} /> : <WalkPanel m={m} start={start} pi={pi} highlight={edit} />}
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Weather:</span>
          <OptionGroup
            aria-label="Choose a weather chain"
            options={WEATHER_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            value={preset}
            onValueChange={(id) => {
              const p = WEATHER_PRESETS.find((q) => q.id === id);
              if (!p) return;
              setPreset(id);
              setM(p.m);
            }}
          />
        </div>
        <div className="space-y-3 rounded-lg border border-border/50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Tomorrow, after a day that is:</span>
            <OptionGroup<number>
              aria-label="Which column of M the sliders edit"
              options={STATES.map((s, i) => ({ value: i, label: s }))}
              value={edit}
              onValueChange={setEdit}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {STATES.map((s, i) => (
              <LabeledSlider
                key={s}
                label={`P(${s.toLowerCase()} tomorrow)`}
                value={m[i][edit]}
                displayValue={fmt(m[i][edit], 2)}
                min={0}
                max={1}
                step={0.01}
                onValueChange={(v) => setEntry(i, v)}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Moving one slider rescales the other two in proportion, so the column always adds up to 1.</p>
        </div>
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          <MatrixView label="M =" entries={m} columnColours={STATE_INK} digits={2} />
          <MatrixView
            label="π ="
            entries={pi ? pi.map((x) => [x]) : [['—'], ['—'], ['—']]}
            rowColours={STATE_INK}
            digits={3}
            ariaLabel={pi ? `Steady state: ${pi.map((x) => fmt(x, 3)).join(', ')}` : 'No unique steady state'}
          />
          <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
            {(sp?.values ?? []).map((c, i) => (
              <DemoStat key={i} label={i === 0 ? 'λ₁ (always 1)' : i === 1 ? 'λ₂' : 'λ₃'} value={fmtComplex(c)} tone="amber" />
            ))}
            <DemoStat label="|λ₂|, the speed" value={sp ? fmt(sp.second, 3) : '—'} />
            <DemoStat label="Mπ = π checked" value={pi ? 'yes' : '—'} />
          </div>
        </div>
        <DemoCallout tone={!pi || (sp && sp.second >= 1) ? 'rose' : undefined}>{explain(pi, sp)}</DemoCallout>
        <DemoNote>
          Column j of M is tomorrow’s weather after a day of type j, so each column adds up to 1 and today’s probabilities p become Mp tomorrow. The steady state
          π is solved exactly from (M − I)π = 0 with the entries adding to 1; it is the eigenvector of M for λ = 1. Arrows are drawn thicker for likelier
          changes; the outlined tank is the column the sliders edit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

