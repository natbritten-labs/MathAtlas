'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, pointerPos, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { cascade, isVulnerable, randomNetwork, type BalanceSheet } from '@/lib/economics/bubbles-and-panics/contagion';
import { FAILED, HEALTHY } from '../shared/colors';
import { forceLayout } from './layout';

/**
 * Fifty banks lending to one another. Each glowing node is a bank, each
 * faint line a loan. Tap a bank to knock it out: losses pulse along the
 * lines to every bank that lent to it, and any whose losses exceed its
 * capital flares red and passes the shock on, round after round. Banks
 * ringed in rose are vulnerable: they lend to so few others that losing a
 * single loan wipes out their capital. Slide the connectivity and the
 * picture changes from isolated islands, through a fragile web, to a dense
 * mesh that shrugs the shock off.
 */

const HEIGHT = 440;
const N = 50;
/** seconds per round of failures */
const ROUND = 0.8;

export function KnockOneOut() {
  const [z, setZ] = useState(3);
  const [capital, setCapital] = useState(0.04);
  const [seed, setSeed] = useState(1);
  const [target, setTarget] = useState<number | null>(null);
  const [focus, setFocus] = useState(0);
  const [showVulnerable, setShowVulnerable] = useState(true);
  const [animating, setAnimating] = useState(false);
  const timeRef = useRef(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const ptsRef = useRef<[number, number][]>([]);

  const sheet: BalanceSheet = useMemo(() => ({ interbank: 0.2, capital }), [capital]);
  const net = useMemo(() => randomNetwork(N, z, seed), [z, seed]);
  const layout = useMemo(() => forceLayout(net, seed), [net, seed]);
  const lenders = useMemo(() => {
    const out: number[][] = Array.from({ length: N }, () => []);
    net.lends.forEach((js, i) => js.forEach((j) => out[j].push(i)));
    return out;
  }, [net]);
  const rounds = useMemo(() => (target === null ? [] : cascade(net, [target], sheet)), [net, target, sheet]);
  const failRound = useMemo(() => {
    const r = new Array<number>(N).fill(-1);
    rounds.forEach((banks, k) => banks.forEach((i) => (r[i] = k)));
    return r;
  }, [rounds]);
  const vulnerable = useMemo(() => net.lends.map((js) => isVulnerable(js.length, sheet)), [net, sheet]);

  function knock(i: number) {
    setTarget(i);
    timeRef.current = 0;
    setAnimating(true);
  }

  useAnimationFrame((dt) => {
    timeRef.current += dt;
    if (timeRef.current > rounds.length * ROUND + 0.8) setAnimating(false);
    redraw();
  }, animating && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const t = target === null ? 0 : animating ? timeRef.current : Infinity;
      const pad = 22;
      const pts = layout.map(([x, y]) => [pad + x * (width - 2 * pad), pad + 8 + y * (height - 2 * pad - 30)] as [number, number]);
      ptsRef.current = pts;
      const failedBy = (i: number) => failRound[i] >= 0 && t >= failRound[i] * ROUND;
      // loans
      ctx.lineWidth = 1;
      for (let i = 0; i < N; i++)
        for (const j of net.lends[i]) {
          const hit = failedBy(j);
          ctx.strokeStyle = hit ? 'rgba(244, 63, 94, 0.35)' : 'rgba(148, 163, 184, 0.16)';
          ctx.beginPath();
          ctx.moveTo(pts[i][0], pts[i][1]);
          ctx.lineTo(pts[j][0], pts[j][1]);
          ctx.stroke();
        }
      // losses travelling from each failed borrower to its lenders
      for (let r = 0; r + 1 <= rounds.length; r++) {
        const s = (t - r * ROUND - 0.1) / (ROUND - 0.15);
        if (s <= 0 || s >= 1) continue;
        for (const j of rounds[r])
          for (const i of lenders[j]) {
            if (failRound[i] >= 0 && failRound[i] <= r) continue;
            const x = pts[j][0] + (pts[i][0] - pts[j][0]) * s;
            const y = pts[j][1] + (pts[i][1] - pts[j][1]) * s;
            ctx.save();
            ctx.shadowColor = FAILED;
            ctx.shadowBlur = 10;
            ctx.fillStyle = '#fda4af';
            ctx.beginPath();
            ctx.arc(x, y, 2.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
      }
      // banks
      for (let i = 0; i < N; i++) {
        const [x, y] = pts[i];
        const deg = net.lends[i].length + lenders[i].length;
        const r = 4 + Math.sqrt(deg) * 1.3;
        const dead = failedBy(i);
        const color = dead ? FAILED : HEALTHY;
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = dead ? 16 : 10;
        ctx.fillStyle = dead ? color : 'rgba(56, 189, 248, 0.9)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (dead) {
          // a burst ring as the bank fails
          const age = t - failRound[i] * ROUND;
          if (age < 0.7) {
            ctx.strokeStyle = `rgba(244, 63, 94, ${1 - age / 0.7})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, r + age * 40, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        if (showVulnerable && vulnerable[i] && !dead) {
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.9)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, r + 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (i === focus) {
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(x, y, r + 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      if (target !== null) drawScreenText(ctx, 'first to fail', pts[target][0], pts[target][1] - 14, { color: '#fecdd3', align: 'center', baseline: 'bottom', font: TINY });
      drawScreenText(ctx, target === null ? 'Tap a bank to knock it out' : '', width / 2, height - 20, { color: ECON.muted, align: 'center', font: '12px ui-sans-serif, system-ui, sans-serif' });
    },
    [layout, net, rounds, failRound, lenders, vulnerable, showVulnerable, focus, target, animating]
  );

  function nearest(px: number, py: number) {
    let best = -1;
    let bd = 26 * 26;
    ptsRef.current.forEach(([x, y], i) => {
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }

  const failedCount = rounds.reduce((s, r) => s + r.length, 0);
  const vulnerableCount = vulnerable.filter(Boolean).length;
  const links = net.lends.reduce((s, l) => s + l.length, 0);
  const done = target !== null && !animating;
  const share = failedCount / N;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full cursor-pointer touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary"
          style={{ height: HEIGHT }}
          tabIndex={0}
          role="img"
          aria-label={`A network of ${N} banks with ${links} loans. ${
            target === null ? 'No bank has failed. Use the arrow keys to choose a bank and Enter to knock it out.' : `Knocking out bank ${target + 1} brought down ${failedCount} banks in ${rounds.length} rounds.`
          }`}
          onPointerDown={(e) => {
            const i = nearest(...pointerPos(e));
            if (i >= 0) {
              setFocus(i);
              knock(i);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
              e.preventDefault();
              setFocus((f) => (f + 1) % N);
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
              e.preventDefault();
              setFocus((f) => (f + N - 1) % N);
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              knock(focus);
            }
          }}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${failedCount} / ${N}`} label="banks failed" alarming={share > 0.05} />
          <DemoStat value={target === null ? '–' : rounds.length - 1} label="rounds of contagion" tone="amber" />
          <DemoStat value={vulnerableCount} label="vulnerable banks" tone="rose" />
          <DemoStat value={(links / N).toFixed(1)} label="loans per bank" tone="cyan" />
        </div>
        <DemoCallout>
          {target === null ? (
            <>
              Tap any bank (or use the arrow keys and Enter). A failed bank repays nothing, and each lender loses its share of
              the loan. Ringed banks lend to fewer than {Math.ceil(0.2 / capital - 1e-9)} others, so a single loss exceeds their
              capital.
            </>
          ) : !done ? (
            <>The shock is spreading…</>
          ) : share > 0.5 ? (
            <>
              {failedCount} of {N} banks gone from one failure. The vulnerable banks were linked into one web, so the shock had a
              path almost everywhere. Raise the connectivity until diversification protects them.
            </>
          ) : share > 0.05 ? (
            <>The shock spread to {failedCount} banks before it ran out of vulnerable neighbours. Try another bank, or change the connectivity.</>
          ) : z < 1.5 ? (
            <>With so few loans, the network is a scatter of small islands: the shock has nowhere to go. Try connectivity 3.</>
          ) : vulnerableCount < 3 ? (
            <>
              Every bank now spreads its lending over many others, so losing one loan is a small dent. This is the robust side.
              It would take a much bigger shock, or a thinner capital buffer, to start a cascade.
            </>
          ) : (
            <>Contained this time: the failed bank’s lenders could absorb the loss. Try a different bank; the same network may fall from another starting point.</>
          )}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Connectivity: average loans per bank"
            value={z}
            displayValue={z.toFixed(1)}
            min={0.5}
            max={10}
            step={0.5}
            tone="cyan"
            onValueChange={(v) => {
              setZ(v);
              setTarget(null);
            }}
          />
          <LabeledSlider
            label="Capital buffer (share of assets)"
            value={capital}
            displayValue={`${(capital * 100).toFixed(1)}%`}
            min={0.02}
            max={0.08}
            step={0.005}
            tone="emerald"
            onValueChange={(v) => {
              setCapital(v);
              if (target !== null) {
                timeRef.current = 0;
                setAnimating(true);
              }
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => knock(Math.floor(Math.random() * N))}>
            Knock out a random bank
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setTarget(null);
            }}
          >
            New network
          </ActionButton>
          <ActionButton onClick={() => setTarget(null)} disabled={target === null}>
            Restore all banks
          </ActionButton>
          <ToggleButton pressed={showVulnerable} onPressedChange={setShowVulnerable}>
            Ring vulnerable banks
          </ToggleButton>
        </div>
        <DemoNote>
          Gai and Kapadia’s set-up: each bank lends 20% of its assets to other banks, split equally among its borrowers, and a
          failed borrower repays nothing. A bank fails when its lost loans exceed its capital. Node size shows how many loans a
          bank is part of.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
