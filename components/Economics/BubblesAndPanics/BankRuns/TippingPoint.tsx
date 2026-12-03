'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { BAD, GOOD, TINY, panel, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { DEFAULT_BANK, withdrawalEquilibria, withdrawalResponse, type Protection } from '@/lib/economics/bubbles-and-panics/bank-runs';
import { PANICKED } from '../shared/colors';

/**
 * Why a run arrives all at once. Left: the crowd's response curve G, the
 * share who will want to withdraw given the share they see withdrawing,
 * against the diagonal where seeing and doing agree. Where they cross are
 * the equilibria. A gold cobweb traces the crowd stepping from one round of
 * withdrawals to the next. Right: the equilibria as the panic grows. The
 * calm branch ends abruptly at a fold, and past it the only equilibrium is
 * a run; lower the panic again and the dot stays up, because withdrawals,
 * once made, are not unmade.
 */

const HEIGHT = 360;
const PANIC_MAX = 0.2;
const b = DEFAULT_BANK;

export function TippingPoint() {
  const [panic, setPanic] = useState(0);
  const [spread, setSpread] = useState(0.02);
  const [insured, setInsured] = useState(false);
  const [day, setDay] = useState(0);
  const protection: Protection = insured ? 'insurance' : 'none';
  const stateRef = useRef(b.pi);
  const pathRef = useRef<number[]>([b.pi]);
  const dayRef = useRef(0);
  const shownRef = useRef(0);
  const [animating, setAnimating] = useState(false);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  // whenever the settings change, the crowd steps from where it is now
  useEffect(() => {
    if (insured || day !== dayRef.current) stateRef.current = b.pi;
    dayRef.current = day;
    const path = [stateRef.current];
    for (let i = 0; i < 80; i++) {
      const f = path[path.length - 1];
      const next = Math.max(f, withdrawalResponse(f, panic, b, spread, protection));
      if (next - f < 1e-4) break;
      path.push(next);
    }
    pathRef.current = path;
    shownRef.current = 0;
    setAnimating(path.length > 1);
  }, [panic, spread, insured, protection, day]);

  useAnimationFrame((dt) => {
    const path = pathRef.current;
    shownRef.current = Math.min(path.length - 1, shownRef.current + dt * 5);
    const i = Math.floor(shownRef.current);
    const t = shownRef.current - i;
    stateRef.current = i + 1 < path.length ? path[i] + (path[i + 1] - path[i]) * t : path[path.length - 1];
    if (shownRef.current >= path.length - 1) {
      setAnimating(false);
      setVersion((v) => v + 1);
    }
    redraw();
  }, animating && visible);

  const branches = useMemo(() => {
    const out: { panic: number; eq: { f: number; stable: boolean }[] }[] = [];
    for (let i = 0; i <= 100; i++) {
      const p = (i / 100) * PANIC_MAX;
      out.push({ panic: p, eq: withdrawalEquilibria(p, b, spread, protection) });
    }
    return out;
  }, [spread, protection]);
  const fold = branches.find((x) => x.eq.length === 1 && x.eq[0].f > 0.9)?.panic ?? null;
  const equilibria = useMemo(() => withdrawalEquilibria(panic, b, spread, protection), [panic, spread, protection]);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 600;
      const lb: Box = wide ? { x: 10, y: 10, w: width / 2 - 15, h: height - 20 } : { x: 10, y: 10, w: width - 20, h: height / 2 - 12 };
      const rb: Box = wide ? { x: width / 2 + 5, y: 10, w: width / 2 - 15, h: height - 20 } : { x: 10, y: height / 2 + 2, w: width - 20, h: height / 2 - 12 };
      // response curve
      const L = panel(ctx, lb, 'Share who want out, given the share they see', { padLeft: 34, padBottom: 26 });
      const side = Math.min(L.w, L.h);
      const ox = L.x + (L.w - side) / 2;
      const oy = L.y + side;
      const X = (f: number) => ox + f * side;
      const Y = (f: number) => oy - f * side;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.strokeRect(ox + 0.5, oy - side + 0.5, side, side);
      for (const v of [0, 0.5, 1]) {
        drawScreenText(ctx, `${v * 100}%`, X(v), oy + 4, { color: ECON.muted, align: 'center', font: TINY });
        drawScreenText(ctx, `${v * 100}%`, ox - 4, Y(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      }
      drawScreenText(ctx, 'seen →', ox + side, oy + 14, { color: ECON.muted, align: 'right', font: TINY });
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0));
      ctx.lineTo(X(1), Y(1));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = PANICKED;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const f = i / 200;
        const g = withdrawalResponse(f, panic, b, spread, protection);
        if (i) ctx.lineTo(X(f), Y(g));
        else ctx.moveTo(X(f), Y(g));
      }
      ctx.stroke();
      // cobweb so far
      const path = pathRef.current;
      const upto = shownRef.current;
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(X(path[0]), Y(path[0]));
      for (let i = 0; i + 1 < path.length && i < upto; i++) {
        const t = Math.min(1, upto - i);
        const next = path[i] + (path[i + 1] - path[i]) * t;
        ctx.lineTo(X(path[i]), Y(next));
        ctx.lineTo(X(next), Y(next));
      }
      ctx.stroke();
      for (const e of equilibria) {
        const color = e.f > 0.9 ? BAD : GOOD;
        ctx.lineWidth = 2;
        ctx.strokeStyle = color;
        ctx.fillStyle = e.stable ? color : ECON.background;
        ctx.beginPath();
        ctx.arc(X(e.f), Y(e.f), 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const s = stateRef.current;
      ctx.save();
      ctx.shadowColor = ECON.price;
      ctx.shadowBlur = 12;
      ctx.fillStyle = ECON.price;
      ctx.beginPath();
      ctx.arc(X(s), Y(s), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // equilibria against panic
      const R = panel(ctx, rb, 'Equilibria as panic rises', { padLeft: 34, padBottom: 26 });
      const PX = (p: number) => R.x + (p / PANIC_MAX) * R.w;
      const PY = (f: number) => R.y + R.h - f * R.h;
      for (const v of [0, 0.5, 1]) drawScreenText(ctx, `${v * 100}%`, R.x - 4, PY(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      for (const v of [0, 0.1, 0.2]) drawScreenText(ctx, `+${Math.round(v * 100)}`, PX(v), R.y + R.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'panic →', R.x + R.w, R.y + R.h + 14, { color: ECON.muted, align: 'right', font: TINY });
      const branch = (pick: (eq: { f: number; stable: boolean }[]) => number | undefined, color: string, dash: number[] = []) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = dash.length ? 1.25 : 2.5;
        ctx.setLineDash(dash);
        ctx.beginPath();
        let on = false;
        for (const x of branches) {
          const f = pick(x.eq);
          if (f === undefined) {
            on = false;
            continue;
          }
          if (on) ctx.lineTo(PX(x.panic), PY(f));
          else ctx.moveTo(PX(x.panic), PY(f));
          on = true;
        }
        ctx.stroke();
        ctx.setLineDash([]);
      };
      branch((eq) => eq.find((e) => e.stable && e.f < 0.9)?.f, GOOD);
      branch((eq) => eq.find((e) => !e.stable)?.f, 'rgba(203, 213, 225, 0.5)', [4, 4]);
      branch((eq) => eq.find((e) => e.f >= 0.9)?.f, BAD);
      if (fold !== null) {
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(PX(fold), R.y);
        ctx.lineTo(PX(fold), R.y + R.h);
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, 'tipping point', PX(fold) + 4, PY(0.55), { color: ECON.price, font: TINY });
      }
      ctx.save();
      ctx.shadowColor = ECON.price;
      ctx.shadowBlur = 14;
      ctx.fillStyle = ECON.price;
      ctx.beginPath();
      ctx.arc(PX(panic), PY(s), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
    [panic, spread, protection, branches, equilibria, fold]
  );

  const s = stateRef.current;
  const running = s > 0.9;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Panic +${Math.round(panic * 100)} points. ${equilibria.length} equilibria. The crowd is at ${Math.round(s * 100)}% withdrawing.${
            fold !== null ? ` The calm equilibrium disappears at about +${Math.round(fold * 100)} points.` : ''
          }`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round(s * 100)}%`} label="withdrawing now" alarming={running} />
          <DemoStat value={equilibria.length} label="equilibria at this panic" />
          <DemoStat value={fold !== null ? `+${Math.round(fold * 100)}` : '–'} label="tipping point (panic)" tone="amber" />
        </div>
        <DemoCallout>
          {insured ? (
            <>With insurance nobody gains by running, the curve is flat at the impatient {Math.round(b.pi * 100)}%, and there is one calm equilibrium.</>
          ) : running && fold !== null && panic < fold ? (
            <>
              The panic is back below the tipping point, but the run goes on: the calm equilibrium exists again, yet the crowd is
              stuck at the other one. Getting back takes something outside the crowd, a new day, a lender of last resort, a
              guarantee.
            </>
          ) : running ? (
            <>
              Past the tipping point the calm crossing is gone. The cobweb shows each round of withdrawals pulling in the next,
              and nothing stops it short of everyone. Now drag the panic back down.
            </>
          ) : equilibria.length > 1 ? (
            <>
              Three crossings: calm (green), a knife-edge in the middle (hollow), and a run (red). The crowd sits at calm.
              Raise the panic slowly: the curve rises, the calm and middle crossings slide together, and then vanish.
            </>
          ) : (
            <>Raise the panic and watch the curve lift off the diagonal.</>
          )}
        </DemoCallout>
        <LabeledSlider label="Panic" value={panic} displayValue={`+${Math.round(panic * 100)} points`} min={0} max={PANIC_MAX} step={0.005} tone="rose" onValueChange={setPanic} />
        <LabeledSlider label="How much depositors differ in nervousness" value={spread} displayValue={spread.toFixed(3)} min={0.01} max={0.05} step={0.005} onValueChange={setSpread} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={insured} onPressedChange={setInsured}>
            Deposit insurance
          </ToggleButton>
          <ActionButton
            onClick={() => setDay((d) => d + 1)}
          >
            New day
          </ActionButton>
        </div>
        <DemoNote>
          G(f) = π + (1 − π) · F((max(π, f) + panic − f*) ÷ spread), with F the logistic distribution, π = 25% impatient and
          break-even f* ≈ 41% from the bank above. Filled dots are stable equilibria, the hollow one unstable.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
