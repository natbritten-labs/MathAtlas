'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import {
  type HandshakeBytes,
  type HandshakeConfig,
  type HandshakePartKind,
  CERT_SIGNATURES,
  DEFAULT_HANDSHAKE,
  INITIAL_WINDOW_BYTES,
  KEY_EXCHANGES,
  algorithmById,
  handshakeBytes,
} from '@/lib/crypto/status';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark, SMALL, formatBytes, formatRatio } from './shared';

/**
 * Where a TLS 1.3 handshake's bytes go: key shares, the public keys in the certificates, and the
 * signatures (one per certificate, one CertificateVerify, one per Certificate Transparency timestamp).
 * Three fixed rows (today's classical handshake, today's hybrid, and ML-DSA certificates) beside the
 * reader's own choice, against the initial congestion window.
 */

const PART_COLOUR: Record<HandshakePartKind, string> = {
  keyShare: INK.key,
  publicKey: INK.public,
  signature: INK.hash,
  other: 'rgba(148, 163, 184, 0.45)',
};

type Row = { name: string; result: HandshakeBytes };

function Bars({ rows }: { rows: Row[] }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const left = w < 480 ? 92 : 150;
      const right = w - 16;
      const top = 22;
      const rowH = (h - top - 28) / rows.length;
      const max = Math.max(INITIAL_WINDOW_BYTES * 1.15, ...rows.map((r) => r.result.total)) * 1.05;
      const x = (b: number) => left + (b / max) * (right - left);
      // Scale.
      const step = max > 60000 ? 20000 : max > 30000 ? 10000 : 5000;
      for (let b = 0; b <= max; b += step) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(x(b), top - 4);
        ctx.lineTo(x(b), h - 26);
        ctx.stroke();
        label(ctx, b === 0 ? '0' : `${b / 1000} kB`, x(b), h - 14, INK.dim, 'center', SMALL);
      }
      // The initial congestion window.
      const iw = x(INITIAL_WINDOW_BYTES);
      ctx.strokeStyle = INK.attack;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(iw, top - 8);
      ctx.lineTo(iw, h - 26);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'initial window 14.6 kB', iw + (iw > right - 120 ? -4 : 4), 9, INK.attack, iw > right - 120 ? 'right' : 'left', SMALL);
      rows.forEach((r, i) => {
        const y = top + i * rowH + rowH / 2;
        const bh = Math.min(22, rowH * 0.55);
        label(ctx, r.name, left - 6, y, i === rows.length - 1 ? INK.accent : INK.text, 'right', SMALL);
        let at = 0;
        for (const p of r.result.parts) {
          if (p.bytes <= 0) continue;
          ctx.fillStyle = PART_COLOUR[p.kind];
          ctx.fillRect(x(at), y - bh / 2, Math.max(1, x(at + p.bytes) - x(at)), bh);
          ctx.strokeStyle = INK.background;
          ctx.strokeRect(x(at), y - bh / 2, Math.max(1, x(at + p.bytes) - x(at)), bh);
          at += p.bytes;
        }
        const end = x(r.result.total);
        const inside = end > right - 60;
        label(ctx, formatBytes(r.result.total), inside ? end - 4 : end + 4, y - bh / 2 - 7, INK.text, inside ? 'right' : 'left', SMALL);
      });
    },
    [rows],
  );
  return <canvas ref={ref} className="h-[250px] w-full rounded-md" aria-label="Bytes in a TLS handshake, split into key shares, public keys, signatures and other certificate fields" />;
}

const PRESETS: { name: string; keyExchange: string; signature: string }[] = [
  { name: 'Classical', keyExchange: 'x25519', signature: 'ecdsa256' },
  { name: 'Hybrid KEM (today)', keyExchange: 'x25519mlkem768', signature: 'ecdsa256' },
  { name: 'Hybrid + ML-DSA-44', keyExchange: 'x25519mlkem768', signature: 'mldsa44' },
];

export function HandshakePanel() {
  const [cfg, setCfg] = useState<HandshakeConfig>({ ...DEFAULT_HANDSHAKE, keyExchange: 'x25519mlkem768', signature: 'mldsa65' });
  const set = (patch: Partial<HandshakeConfig>) => setCfg((c) => ({ ...c, ...patch }));

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    for (const p of PRESETS) {
      const result = handshakeBytes({ ...cfg, keyExchange: p.keyExchange, signature: p.signature });
      if (result) out.push({ name: p.name, result });
    }
    const mine = handshakeBytes(cfg);
    if (mine) out.push({ name: 'Your choice', result: mine });
    return out;
  }, [cfg]);

  const mine = handshakeBytes(cfg);
  const classical = rows[0]?.result ?? null;
  const sig = algorithmById(cfg.signature);
  const kx = KEY_EXCHANGES.find((k) => k.id === cfg.keyExchange);
  const signatures = mine?.parts.find((p) => p.kind === 'signature');
  const keys = mine?.parts.find((p) => p.kind === 'publicKey');
  const shares = mine ? mine.parts.filter((p) => p.kind === 'keyShare').reduce((s, p) => s + p.bytes, 0) : 0;

  return (
    <>
      <Dark>
        <Bars rows={rows} />
        <Legend>
          <Key colour={PART_COLOUR.keyShare}>key shares</Key>
          <Key colour={PART_COLOUR.publicKey}>public keys in certificates</Key>
          <Key colour={PART_COLOUR.signature}>signatures</Key>
          <Key colour={PART_COLOUR.other}>other certificate fields (assumed)</Key>
          <Key colour={INK.attack} dashed>
            initial congestion window
          </Key>
        </Legend>
        {mine && (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[340px] text-[11px]">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pr-2 font-normal">your choice</th>
                  <th className="pr-2 text-right font-normal">count × size</th>
                  <th className="text-right font-normal">bytes</th>
                </tr>
              </thead>
              <tbody className="font-mono text-slate-300">
                {mine.parts.map((p) => (
                  <tr key={p.label}>
                    <td className="pr-2 font-sans" style={{ color: PART_COLOUR[p.kind] === PART_COLOUR.other ? INK.dim : PART_COLOUR[p.kind] }}>
                      {p.label} ({p.from})
                    </td>
                    <td className="pr-2 text-right">
                      {p.count} × {p.each.toLocaleString('en-GB')}
                    </td>
                    <td className="text-right">{p.bytes.toLocaleString('en-GB')}</td>
                  </tr>
                ))}
                <tr className="border-t border-slate-700">
                  <td className="pr-2 font-sans">total</td>
                  <td />
                  <td className="text-right">{mine.total.toLocaleString('en-GB')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Dark>
      <DemoControls>
        <OptionGroup<string>
          aria-label="Key exchange"
          options={KEY_EXCHANGES.map((k) => ({ value: k.id, label: k.name }))}
          value={cfg.keyExchange}
          onValueChange={(keyExchange) => set({ keyExchange })}
        />
        <OptionGroup<string>
          aria-label="Certificate signatures"
          options={CERT_SIGNATURES.map((id) => ({ value: id, label: algorithmById(id)?.name.replace(' (Falcon)', '') ?? id }))}
          value={cfg.signature}
          onValueChange={(signature) => set({ signature })}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Certificates sent" value={cfg.certificates} min={1} max={4} onValueChange={(certificates) => set({ certificates })} />
          <LabeledSlider label="Transparency timestamps" value={cfg.timestamps} min={0} max={3} onValueChange={(timestamps) => set({ timestamps })} />
          <LabeledSlider
            label="Other bytes per certificate"
            value={cfg.otherBytesPerCertificate}
            displayValue={`${cfg.otherBytesPerCertificate} B`}
            min={0}
            max={2000}
            step={100}
            onValueChange={(otherBytesPerCertificate) => set({ otherBytesPerCertificate })}
          />
        </div>
        {mine && classical && sig && kx ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={formatBytes(mine.total)} label="your handshake’s total" />
              <DemoStat value={`+${formatBytes(mine.total - classical.total)}`} label={`over classical (${formatRatio(mine.total / classical.total)})`} tone={mine.total > 2 * classical.total ? 'rose' : undefined} />
              <DemoStat value={formatBytes(mine.authentication)} label="on keys and signatures" />
              <DemoStat value={mine.fitsInitialWindow ? 'yes' : 'no'} label="server’s reply fits the initial window" alarming={!mine.fitsInitialWindow} />
            </div>
            <DemoCallout tone={mine.fitsInitialWindow ? undefined : 'rose'}>
              {`Key shares: ${formatBytes(shares)} (${kx.name}). Signatures: ${signatures?.count} × ${formatBytes(sig.output)} = ${formatBytes(signatures?.bytes ?? 0)}; public keys: ${keys?.count} × ${formatBytes(sig.publicKey)}. `}
              {mine.fitsInitialWindow
                ? `The server’s ${formatBytes(mine.server)} fit in the first ${formatBytes(INITIAL_WINDOW_BYTES)} it may send, so no extra round trip.`
                : `The server’s ${formatBytes(mine.server)} overflow the first ${formatBytes(INITIAL_WINDOW_BYTES)} it may send: on a fresh connection it must wait a round trip for acknowledgements before sending the rest.`}{' '}
              {!kx.postQuantum ? 'And this key exchange is not post-quantum: recorded sessions could be decrypted later.' : ''}
            </DemoCallout>
          </>
        ) : (
          <DemoCallout>—: this combination cannot be computed.</DemoCallout>
        )}
        <DemoNote>
          A simplified count: one signature scheme for the whole chain, each certificate signed by its issuer (the root is not sent), one CertificateVerify
          signature, and timestamps from Certificate Transparency logs signed with the same scheme. Real chains mix schemes and add framing; the other bytes per
          certificate (names, dates, extensions) are an assumption you can change. The window is TCP’s initial ten segments of 1,460 bytes (RFC 6928). Colours:
          key shares amber, public keys emerald, signatures violet.
        </DemoNote>
      </DemoControls>
    </>
  );
}
