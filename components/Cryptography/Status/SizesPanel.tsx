'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import {
  type Algorithm,
  type Role,
  type SizeMeasure,
  type SortKey,
  classicalCounterpart,
  selectAlgorithms,
  sizeOf,
  sizeRatio,
} from '@/lib/crypto/status';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark, FAMILY_COLOUR, FAMILY_LABEL, SMALL, formatBytes, formatRatio } from './shared';

/**
 * The standards side by side: a log-scale bar per algorithm (public key, ciphertext or signature, or
 * both), coloured by the hard problem it rests on, with the classical schemes in slate for comparison.
 * Tap a bar or a table row for the details and how it compares with what it replaces.
 */

const ROW = 19;
const TOP = 24;
const BOTTOM = 26;
const LOG_MIN = 1; // 10 bytes
const LOG_MAX = 5; // 100 kB

function leftMargin(width: number) {
  return width < 480 ? 112 : 150;
}

function SizeBars({ list, measure, selected, onSelect }: { list: Algorithm[]; measure: SizeMeasure; selected: string; onSelect: (id: string) => void }) {
  const height = TOP + BOTTOM + list.length * ROW;
  const ref = useCanvas(
    (ctx, w, h) => {
      const left = leftMargin(w);
      const right = w - 52;
      const x = (bytes: number) => left + ((Math.log10(Math.max(bytes, 10)) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (right - left);
      // Grid at powers of ten.
      ctx.font = SMALL;
      for (let e = LOG_MIN; e <= LOG_MAX; e++) {
        const px = x(10 ** e);
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(px, TOP - 6);
        ctx.lineTo(px, h - BOTTOM + 4);
        ctx.stroke();
        label(ctx, ['10 B', '100 B', '1 kB', '10 kB', '100 kB'][e - 1], px, h - BOTTOM + 14, INK.dim, 'center', SMALL);
      }
      label(ctx, 'bytes (log scale)', left, 10, INK.dim, 'left', SMALL);
      list.forEach((a, i) => {
        const y = TOP + i * ROW + ROW / 2;
        const v = sizeOf(a, measure);
        const colour = FAMILY_COLOUR[a.family];
        const isSel = a.id === selected;
        if (isSel) {
          ctx.fillStyle = 'rgba(52, 211, 153, 0.12)';
          ctx.fillRect(0, y - ROW / 2, w, ROW);
        }
        ctx.fillStyle = colour;
        ctx.globalAlpha = a.quantumSafe ? 0.9 : 0.55;
        ctx.fillRect(left, y - 6, Math.max(2, x(v) - left), 12);
        ctx.globalAlpha = 1;
        if (!a.quantumSafe) {
          ctx.strokeStyle = colour;
          ctx.setLineDash([3, 2]);
          ctx.strokeRect(left + 0.5, y - 5.5, Math.max(2, x(v) - left) - 1, 11);
          ctx.setLineDash([]);
        }
        label(ctx, a.name.replace(' (Falcon)', ''), left - 6, y, isSel ? INK.accent : a.quantumSafe ? INK.text : INK.dim, 'right', SMALL);
        label(ctx, formatBytes(v), x(v) + 4, y, INK.text, 'left', SMALL);
      });
    },
    [list, measure, selected],
  );
  return (
    <canvas
      ref={ref}
      className="w-full cursor-pointer rounded-md"
      style={{ height }}
      aria-label="Sizes of post-quantum and classical algorithms, as bars on a logarithmic scale"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const i = Math.floor((e.clientY - r.top - TOP) / ROW);
        if (i >= 0 && i < list.length) onSelect(list[i].id);
      }}
    />
  );
}

const MEASURE_WORD: Record<SizeMeasure, string> = { publicKey: 'public key', output: 'ciphertext or signature', both: 'public key + output' };

export function SizesPanel() {
  const [measure, setMeasure] = useState<SizeMeasure>('output');
  const [role, setRole] = useState<Role | 'all'>('all');
  const [pqOnly, setPqOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('size');
  const [selected, setSelected] = useState('mldsa44');

  const list = useMemo(() => selectAlgorithms({ role, postQuantumOnly: pqOnly }, measure, sort), [role, pqOnly, measure, sort]);
  const current = list.find((a) => a.id === selected) ?? list[0];
  const counterpart = current ? classicalCounterpart(current) : null;
  const ratio = current && counterpart && current.id !== counterpart.id ? sizeRatio(current, counterpart, measure) : null;
  const families = Array.from(new Set(list.map((a) => a.family)));
  const smallest = list.length ? list.reduce((m, a) => (sizeOf(a, measure) < sizeOf(m, measure) ? a : m)) : null;
  const largest = list.length ? list.reduce((m, a) => (sizeOf(a, measure) > sizeOf(m, measure) ? a : m)) : null;

  const outputWord = (a: Algorithm) => (a.role === 'signature' ? 'signature' : a.status === 'classical' ? 'key share' : 'ciphertext');

  return (
    <>
      <Dark>
        {list.length ? (
          <SizeBars list={list} measure={measure} selected={current?.id ?? ''} onSelect={setSelected} />
        ) : (
          <p className="py-8 text-center text-sm text-slate-400">Nothing matches these filters.</p>
        )}
        <Legend>
          {families.map((f) => (
            <Key key={f} colour={FAMILY_COLOUR[f]} dashed={f === 'factoring' || f === 'elliptic curve'}>
              {FAMILY_LABEL[f]}
            </Key>
          ))}
        </Legend>
        <div className="relative max-h-72 overflow-auto rounded-md border border-slate-800">
          <table className="w-full min-w-[560px] text-[11px]">
            <thead className="sticky top-0 bg-slate-950">
              <tr className="text-left text-slate-500">
                <th className="px-2 py-1 font-normal">algorithm</th>
                <th className="px-2 py-1 font-normal">hard problem</th>
                <th className="px-2 py-1 font-normal">security</th>
                <th className="px-2 py-1 text-right font-normal">public key</th>
                <th className="px-2 py-1 text-right font-normal">ciphertext / signature</th>
                <th className="px-2 py-1 font-normal">status</th>
              </tr>
            </thead>
            <tbody className="text-slate-300">
              {list.map((a) => (
                <tr
                  key={a.id}
                  onClick={() => setSelected(a.id)}
                  className={`cursor-pointer align-top ${a.id === current?.id ? 'bg-emerald-500/10' : 'hover:bg-slate-800/50'}`}
                >
                  <td className="px-2 py-1 font-semibold" style={{ color: FAMILY_COLOUR[a.family] }}>
                    {a.name}
                  </td>
                  <td className="px-2 py-1">{FAMILY_LABEL[a.family]}</td>
                  <td className="px-2 py-1">{a.category ? `Category ${a.category}` : `${a.classicalBits}-bit, none vs quantum`}</td>
                  <td className="px-2 py-1 text-right font-mono">{a.publicKey.toLocaleString('en-GB')}</td>
                  <td className="px-2 py-1 text-right font-mono">{a.output.toLocaleString('en-GB')}</td>
                  <td className="px-2 py-1">{a.standard}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Dark>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<SizeMeasure>
            aria-label="Size to show"
            options={[
              { value: 'publicKey', label: 'Public key' },
              { value: 'output', label: 'Ciphertext / signature' },
              { value: 'both', label: 'Both' },
            ]}
            value={measure}
            onValueChange={setMeasure}
          />
          <OptionGroup<Role | 'all'>
            aria-label="Kind of algorithm"
            options={[
              { value: 'all', label: 'All' },
              { value: 'kem', label: 'Key exchange' },
              { value: 'signature', label: 'Signatures' },
            ]}
            value={role}
            onValueChange={setRole}
          />
          <ToggleButton pressed={pqOnly} onPressedChange={setPqOnly}>
            Post-quantum only
          </ToggleButton>
          <OptionGroup<SortKey>
            aria-label="Sort by"
            options={[
              { value: 'size', label: 'Sort by size' },
              { value: 'security', label: 'by security' },
              { value: 'name', label: 'by name' },
            ]}
            value={sort}
            onValueChange={setSort}
          />
        </div>
        {current && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={formatBytes(current.publicKey)} label={`${current.name}: public key`} />
              <DemoStat value={formatBytes(current.output)} label={outputWord(current)} />
              <DemoStat
                value={ratio === null ? '—' : formatRatio(ratio)}
                label={counterpart && ratio !== null ? `${MEASURE_WORD[measure]} vs ${counterpart.name}` : 'a classical scheme itself'}
                tone={ratio !== null && ratio > 10 ? 'rose' : undefined}
              />
              <DemoStat value={current.category ? `Category ${current.category}` : `${current.classicalBits} bits`} label={current.category === 2 ? 'as hard as a SHA-256 collision' : current.quantumSafe ? `as hard as AES-${current.classicalBits} key search` : 'classical bits: Shor breaks it'} />
            </div>
            <DemoCallout>
              <strong>{current.name}</strong> ({current.standard}): {current.note}
              {smallest && largest && list.length > 1
                ? ` In this view the ${MEASURE_WORD[measure]} runs from ${formatBytes(sizeOf(smallest, measure))} (${smallest.name}) to ${formatBytes(sizeOf(largest, measure))} (${largest.name}), a factor of ${formatRatio(sizeRatio(largest, smallest, measure))}.`
                : ''}
            </DemoCallout>
          </>
        )}
        <DemoNote>
          Sizes in bytes from FIPS 203, 204 and 205; Falcon’s from its specification and HQC’s from its August 2025 specification, since FIPS 206 and the HQC
          standard are still being written (as of November 2026). Classical schemes are dashed and slate: ECDSA in raw r ‖ s form (DER adds 6–8 bytes), RSA counting
          the modulus only. A Category is NIST’s yardstick: 1 is as hard as finding an AES-128 key, 3 AES-192, 5 AES-256, 2 a SHA-256 collision.
        </DemoNote>
      </DemoControls>
    </>
  );
}
