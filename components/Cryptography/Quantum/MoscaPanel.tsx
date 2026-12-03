'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { moscaRisk } from '@/lib/crypto/quantum-threat';
import { EVE, ALICE, BOB, INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { Dark } from './shared';

/**
 * Mosca's inequality, x + y > z, as a timeline, and the vault. Alice sends Bob a message every year;
 * Eve copies each one into her vault. Until the migration ends (year y) the key exchange is quantum-
 * vulnerable; afterwards it is post-quantum. When the clock passes z the quantum computer arrives and
 * the vulnerable recordings open: those still meant to be secret (sent at s with s + x > z) are read.
 */

const SMALL = '10px ui-sans-serif, system-ui, sans-serif';
const START_YEAR = 2026;
const PRESETS = [
  { label: 'A chat', x: 1 },
  { label: 'A trade secret', x: 10 },
  { label: 'Medical records', x: 50 },
];

type Packet = { s: number; vulnerable: boolean };

export function MoscaPanel() {
  const [x, setX] = useState(10);
  const [y, setY] = useState(10);
  const [z, setZ] = useState(15);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const risk = moscaRisk(x, y, z);
  const span = Math.min(110, Math.max(30, Math.ceil(Math.max(x + y, z) / 5) * 5 + 5));
  const tt = Math.min(t, span);

  useAnimationLoop((dt) => {
    setT((old) => {
      const next = Math.min(span, old + dt * (span / 12));
      if (next >= span) setRunning(false);
      return next;
    });
  }, running);

  // One message a year, sent half-way through each year (so the count agrees with the inequality).
  const packets: Packet[] = [];
  for (let k = 0; k < span; k++) packets.push({ s: k + 0.5, vulnerable: k + 0.5 < y });
  const recorded = packets.filter((p) => p.s <= tt);
  const opened = tt >= z;
  // A vulnerable recording is read as soon as the quantum computer exists: at z, or when sent if later.
  const readAt = (p: Packet) => Math.max(p.s, z);
  const isRead = (p: Packet) => p.vulnerable && tt >= readAt(p);
  const stillSecret = (p: Packet) => p.s + x > readAt(p);
  const readSecret = recorded.filter((p) => isRead(p) && stillSecret(p));

  const ref = useCanvas(
    (ctx, w, h) => {
      const left = 64;
      const right = w - 14;
      const X = (yr: number) => left + (Math.min(yr, span) / span) * (right - left);
      // Timeline rows.
      const rowMig = 26;
      const rowData = 54;
      const axisY = 80;
      ctx.fillStyle = INK.bitOff;
      ctx.fillRect(left, rowMig - 7, right - left, 14);
      ctx.fillRect(left, rowData - 7, right - left, 14);
      label(ctx, 'migration', left - 6, rowMig, INK.lattice, 'right', SMALL);
      label(ctx, 'secrecy', left - 6, rowData, INK.plain, 'right', SMALL);
      ctx.fillStyle = INK.lattice;
      ctx.fillRect(left, rowMig - 7, X(y) - left, 14);
      if (y > 0) label(ctx, `y = ${y}`, (left + X(y)) / 2, rowMig, INK.background, 'center', SMALL);
      // The last message sent before the migration ends must stay secret from y until y + x.
      ctx.fillStyle = INK.plain;
      ctx.fillRect(X(y), rowData - 7, X(y + x) - X(y), 14);
      if (risk?.atRisk) {
        ctx.fillStyle = INK.attack;
        ctx.fillRect(X(Math.max(z, y)), rowData - 7, X(x + y) - X(Math.max(z, y)), 14);
      }
      if (x > 0) label(ctx, `x = ${x}`, X(y) + 4, rowData, INK.background, 'left', SMALL);
      // Axis.
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(left, axisY);
      ctx.lineTo(right, axisY);
      ctx.stroke();
      const step = span > 60 ? 20 : 10;
      for (let yr = 0; yr <= span; yr += step) {
        ctx.beginPath();
        ctx.moveTo(X(yr), axisY);
        ctx.lineTo(X(yr), axisY + 4);
        ctx.stroke();
        label(ctx, `${START_YEAR + yr}`, X(yr), axisY + 12, INK.dim, 'center', SMALL);
      }
      // The quantum computer arrives at z.
      ctx.save();
      ctx.strokeStyle = INK.quantum;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(X(z), 10);
      ctx.lineTo(X(z), h - 8);
      ctx.stroke();
      ctx.restore();
      label(ctx, `quantum computer, z = ${z}`, X(z) + 4, 8, INK.quantum, X(z) > w * 0.6 ? 'right' : 'left', SMALL);
      // The clock.
      ctx.strokeStyle = INK.changed;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(X(tt), rowMig - 12);
      ctx.lineTo(X(tt), h - 8);
      ctx.stroke();

      // The channel and the vault.
      const chanY = 118;
      const ax = 34;
      const bx = w - 34;
      label(ctx, ALICE.name, ax, chanY - 14, ALICE.colour, 'center', SMALL);
      label(ctx, BOB.name, bx, chanY - 14, BOB.colour, 'center', SMALL);
      disc(ctx, ax, chanY, 6, ALICE.colour);
      disc(ctx, bx, chanY, 6, BOB.colour);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax + 8, chanY);
      ctx.lineTo(bx - 8, chanY);
      ctx.stroke();
      // The message in flight this year.
      const s = Math.floor(tt);
      const frac = tt - s;
      if (tt < span && running) {
        const vuln = s + 0.5 < y;
        const px = ax + 8 + frac * (bx - ax - 16);
        ctx.fillStyle = vuln ? INK.cipher : INK.lattice;
        ctx.fillRect(px - 5, chanY - 4, 10, 8);
        // Eve's copy drops towards the vault.
        const ex = w / 2;
        if (px > ex) {
          const drop = Math.min(1, (px - ex) / 60);
          ctx.globalAlpha = 0.8;
          ctx.fillRect(ex - 4, chanY + 8 + drop * 26, 8, 6);
          ctx.globalAlpha = 1;
        }
      }
      // Eve and the vault.
      const vaultTop = chanY + 40;
      const vaultLeft = 16;
      const vaultRight = w - 16;
      const vaultBottom = h - 10;
      label(ctx, `${EVE.name} records everything`, w / 2, chanY + 20, EVE.colour, 'center', SMALL);
      ctx.strokeStyle = opened ? INK.quantum : 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(vaultLeft, vaultTop, vaultRight - vaultLeft, vaultBottom - vaultTop);
      label(ctx, opened ? 'vault opened by the quantum computer' : 'vault: locked', vaultLeft + 6, vaultTop + 10, opened ? INK.quantum : INK.dim, 'left', SMALL);
      const cell = Math.max(5, Math.min(14, Math.floor((vaultRight - vaultLeft - 12) / 30)));
      const perRow = Math.max(1, Math.floor((vaultRight - vaultLeft - 12) / (cell + 2)));
      recorded.forEach((p, i) => {
        const cx = vaultLeft + 6 + (i % perRow) * (cell + 2);
        const cy = vaultTop + 20 + Math.floor(i / perRow) * (cell + 2);
        if (cy + cell > vaultBottom - 2) return;
        let colour: string = p.vulnerable ? INK.cipher : INK.lattice;
        if (isRead(p)) colour = stillSecret(p) ? INK.attack : 'rgba(148, 163, 184, 0.35)';
        ctx.fillStyle = colour;
        ctx.fillRect(cx, cy, cell, cell);
        if (isRead(p) && stillSecret(p) && cell >= 9) {
          ctx.fillStyle = INK.background;
          ctx.fillRect(cx + cell / 2 - 1, cy + 2, 2, cell - 4);
        }
      });
    },
    [x, y, z, tt, span, running],
  );

  return (
    <>
      <Dark>
        <canvas
          ref={ref}
          className="h-[290px] w-full rounded-md"
          aria-label="Mosca’s inequality as a timeline, and Eve’s vault of recorded messages"
        />
        <Legend>
          <Key colour={INK.lattice}>migration to post-quantum (y), and messages sent after it</Key>
          <Key colour={INK.plain}>how long data must stay secret (x)</Key>
          <Key colour={INK.cipher}>recorded, quantum-vulnerable</Key>
          <Key colour={INK.attack}>read while still secret</Key>
          <Key colour={INK.quantum} dashed>
            quantum computer arrives (z)
          </Key>
        </Legend>
      </Dark>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="x: years the data must stay secret" value={x} displayValue={`${x} y`} min={1} max={75} onValueChange={setX} />
          <LabeledSlider label="y: years to migrate" value={y} displayValue={`${y} y`} min={1} max={30} onValueChange={setY} />
          <LabeledSlider label="z: years until a quantum computer" value={z} displayValue={`${z} y`} min={1} max={50} onValueChange={setZ} tone="fuchsia" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setX(p.x)}>
              {p.label}: {p.x} {p.x === 1 ? 'year' : 'years'}
            </ActionButton>
          ))}
        </div>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && tt >= span) setT(0);
            setRunning((v) => !v);
          }}
          onStep={() => setT((old) => Math.min(span, Math.floor(old) + 1))}
          onReset={() => {
            setRunning(false);
            setT(0);
          }}
        >
          <span className="text-xs text-muted-foreground">
            Year <span className="font-mono text-foreground">{START_YEAR + Math.floor(tt)}</span>
          </span>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${x + y} years`} label="x + y: how long today’s data needs protecting" />
          <DemoStat value={`${z} years`} label="z: until a quantum computer" tone="fuchsia" />
          <DemoStat
            value={risk ? (risk.atRisk ? `${risk.exposedYears} years` : `${risk.margin} years`) : '—'}
            label={risk?.atRisk ? 'exposed: secrets readable early' : 'safety margin'}
            alarming={!!risk?.atRisk}
          />
          <DemoStat value={`${readSecret.length} of ${recorded.length}`} label="recordings Eve reads while still secret" alarming={readSecret.length > 0} />
        </div>
        <DemoCallout tone={risk?.atRisk ? 'rose' : 'teal'}>
          {!risk
            ? '—'
            : risk.atRisk
              ? `x + y = ${x + y} > z = ${z}: data sent today is already at risk. A message sent just before the migration ends, in ${START_YEAR + y - 1}, must stay secret into ${START_YEAR + y + x - 1}, but a quantum computer could read its recording from ${START_YEAR + Math.max(z, y - 1)}. Press Play to watch the vault fill and then open.`
              : `x + y = ${x + y} ≤ z = ${z}: everything sent before the migration ends has stopped mattering by the time a quantum computer could read it, with ${risk.margin} year${risk.margin === 1 ? '' : 's'} to spare.`}
        </DemoCallout>
        <DemoNote>
          Nobody knows z: it is the number you are betting on, and the estimates below show why many security agencies plan as if it could be small. One
          message is drawn per year. Recordings made after the migration use post-quantum key exchange and stay locked.
        </DemoNote>
      </DemoControls>
    </>
  );
}
