'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { MAX_PRIME_SYMBOLS, PRIME_SIGNS, nthPrime, primeCode, primeDecode } from '@/lib/logic/godel';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { Board, Caption, INK, PixelSvg, Presets, Wide, plural } from '../shared/kit';
import { holdStill } from '@/components/Functions/shared/Plot';

const split = (s: string) => [...s.replace(/\s/g, '')];
const NOT = PRIME_SIGNS.indexOf('¬') + 1;

/** The sign on top of a tower. Pull it up or down to change it. */
function Cap({ sign, power, unit, x, y, width, picked, onTurn, onPick }: { sign: string; power: number; unit: number; x: number; y: number; width: number; picked: boolean; onTurn: (power: number) => void; onPick: () => void }) {
  const drag = useSinglePointerDrag<{ y: number; from: number }, SVGGElement>({
    onStart: (e) => {
      onPick();
      return { y: e.clientY, from: power };
    },
    onMove: (e, s) => onTurn(s.from + Math.round((s.y - e.clientY) / unit)),
    onCancel: (s) => onTurn(s.from),
  });
  return (
    <g ref={holdStill} {...drag} style={{ touchAction: 'none', cursor: 'ns-resize' }}>
      <rect x={x + 1} y={y - 30} width={width - 2} height={44} rx={6} fill={picked ? 'rgba(253,224,71,0.18)' : 'transparent'} stroke={picked ? INK.picked : 'transparent'} />
      <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={20} fontWeight={700} fontFamily="ui-monospace, monospace" fill={INK.picked}>{sign}</text>
    </g>
  );
}

export function GodelNumberingDemo() {
  const [signs, setSigns] = useState<string[]>(split('S0+0=S0'));
  const [pick, setPick] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const code = useMemo(() => primeCode(signs), [signs]);
  const digits = String(code);
  const clean = typed.replace(/[\s,]/g, '');
  const ok = /^\d{1,400}$/.test(clean) && clean !== '0';
  const factored = useMemo(() => (ok ? primeDecode(BigInt(clean)) : null), [ok, clean]);
  const readable = factored && factored.left === BigInt(1) && !factored.signs.includes('?') && factored.signs.length > 0;
  const add = (s: string) => signs.length < MAX_PRIME_SYMBOLS && setSigns([...signs, s]);
  const turn = (i: number, power: number) => {
    const next = PRIME_SIGNS[Math.max(1, Math.min(PRIME_SIGNS.length, power)) - 1];
    if (next !== signs[i]) setSigns(signs.map((s, j) => (j === i ? next : s)));
  };
  const remove = (i: number) => {
    setSigns(signs.filter((_, j) => j !== i));
    setPick(null);
  };
  const chosen = pick !== null && pick < signs.length ? pick : null;
  const powers = signs.map((s) => PRIME_SIGNS.indexOf(s as '0') + 1);
  return (
    <DemoFrame>
      <Board>
        <Caption>One prime for each place, in order. The height of its tower is the number of the sign in that place. Pull a yellow sign up or down to change it, and watch the number below.</Caption>
        <Wide label="Towers of primes">
          <div style={{ minWidth: Math.max(1, signs.length) * 38 }}>
            <PixelSvg height={270} label={`${signs.join('')} as powers of the first ${signs.length} primes`}>
              {(w, h) => {
                const s = Math.min(70, w / Math.max(1, signs.length));
                const x0 = (w - s * signs.length) / 2;
                const u = (h - 84) / PRIME_SIGNS.length;
                return signs.map((c, i) => {
                  const x = x0 + i * s;
                  return (
                    <g key={i} role="slider" tabIndex={0} aria-label={`Place ${i + 1}, prime ${nthPrime(i)}`} aria-valuemin={1} aria-valuemax={PRIME_SIGNS.length} aria-valuenow={powers[i]} aria-valuetext={`${c}, power ${powers[i]}`} className="cursor-pointer focus:outline-none focus-visible:[outline:2px_solid_#fde047]" onClick={() => setPick(i)} onFocus={() => setPick(i)} onKeyDown={(e) => {
                      const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
                      if (d) turn(i, powers[i] + d);
                      else if (e.key === 'Delete' || e.key === 'Backspace') remove(i);
                      else return;
                      e.preventDefault();
                    }}>
                      <rect x={x} y={0} width={s} height={h} fill="transparent" />
                      {Array.from({ length: powers[i] }, (_, k) => <rect key={k} x={x + 4} y={h - 52 - (k + 1) * u} width={s - 8} height={u - 2} rx={2} fill={INK.blue} opacity={0.55 + (0.45 * k) / PRIME_SIGNS.length} />)}
                      <Cap sign={c} power={powers[i]} unit={u} x={x} y={h - 52 - powers[i] * u} width={s} picked={chosen === i} onTurn={(p) => turn(i, p)} onPick={() => setPick(i)} />
                      <text x={x + s / 2} y={h - 30} textAnchor="middle" fontSize={16} fill={INK.text}>{nthPrime(i)}<tspan dy={-7} fontSize={12} fill={INK.yes}>{powers[i]}</tspan></text>
                      {i > 0 && <text x={x} y={h - 30} textAnchor="middle" fontSize={14} fill={INK.dim}>·</text>}
                    </g>
                  );
                });
              }}
            </PixelSvg>
          </div>
        </Wide>
        <div>
          <Caption>All of them multiplied: the code of <span className="font-mono">{signs.join('') || 'nothing'}</span>, {plural(digits.length, 'digit')}</Caption>
          <p className="max-h-32 overflow-y-auto font-mono text-base [overflow-wrap:anywhere]" tabIndex={0} aria-label="The code" style={{ color: INK.yes }}>{digits}</p>
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Add a sign">
          {PRIME_SIGNS.map((s, i) => <button key={s} type="button" disabled={signs.length >= MAX_PRIME_SYMBOLS} onClick={() => add(s)} aria-label={`Add ${s}, sign number ${i + 1}`} className="min-h-11 min-w-11 rounded-md border bg-background font-mono text-lg hover:bg-accent disabled:opacity-40">{s}<sub className="ml-0.5 text-[10px] text-muted-foreground">{i + 1}</sub></button>)}
        </div>
        <Presets items={[['0=0'], ['S0+0=S0'], ['¬(S0=0)'], ['∀x¬(Sx=0)'], ['∀x(x·0=0)']]} onPick={(t) => { setSigns(split(t)); setPick(null); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={chosen === null} onClick={() => remove(chosen!)}>{chosen === null ? 'Remove a sign' : `Remove ${signs[chosen]} from place ${chosen + 1}`}</ActionButton>
          <ActionButton onClick={() => setTyped(digits)}>Copy this code to the box below</ActionButton>
          <ActionButton disabled={!signs.length} onClick={() => setSigns([])}>Clear</ActionButton>
        </div>
        <TextField label="Now backwards: any whole number, taken apart into primes" value={typed} onChange={setTyped} maxLength={520} error={typed && !ok ? 'type a whole number above 0, with at most 400 digits' : null} />
        <DemoCallout tone={readable ? 'emerald' : factored ? 'rose' : undefined}>
          {factored ? (readable ? <>This number is the code of <span className="font-mono text-lg">{factored.signs.join('')}</span>. No other text has it, because a number splits into primes in only one way.</> : factored.left !== BigInt(1) ? <>This number is not the code of a text. A prime above {nthPrime(MAX_PRIME_SYMBOLS - 1)} is left over{factored.powers.some((p) => p.power) ? ', or a gap comes first' : ''}.</> : <>This number is not the code of a text: some place has no sign, or a power above {PRIME_SIGNS.length}.</>) : <>The text begins with ¬ exactly when its code can be divided by 2<sup>{NOT}</sup> and not by 2<sup>{NOT + 1}</sup>. {signs.length ? `Here it ${signs[0] === '¬' ? 'can, and it does' : 'does not'}. ` : ''}So a remark about text has become a remark about numbers.</>}
        </DemoCallout>
        <DemoNote>Gödel used this trick in 1931, with a slightly different list of signs. Up to {MAX_PRIME_SYMBOLS} signs fit here.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
