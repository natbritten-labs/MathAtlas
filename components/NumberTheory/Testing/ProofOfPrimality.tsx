'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { certify, checkCertificate, type Certificate } from '@/lib/number-theory/factoring';
import { parseBig, powModB, showBig } from '@/lib/number-theory/big';
import { Board, Caption, Factors, Key, Reading, Readings, Stage, TextField, clamp, count, dot, list, plural, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRESETS = [{ value: '7919', label: '7919' }, { value: '1000003', label: '1,000,003' }, { value: '2^61-1', label: '2^61 − 1' }, { value: '2^89-1', label: '2^89 − 1' }, { value: '10^24+7', label: '10^24 + 7' }];
interface Placed { c: Certificate; x: number; depth: number; from: number }

/** Lay the tree out: leaves in order along the bottom, each parent above the middle of its children. */
function layout(root: Certificate): { nodes: Placed[]; leaves: number; depth: number } {
  const nodes: Placed[] = [];
  let leaves = 0;
  let deepest = 0;
  const visit = (c: Certificate, depth: number, from: number): number => {
    const me = nodes.length;
    nodes.push({ c, x: 0, depth, from });
    deepest = Math.max(deepest, depth);
    const xs = c.below.map((b) => visit(b, depth + 1, me));
    nodes[me].x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : leaves++ + 0.5;
    return nodes[me].x;
  };
  visit(root, 0, -1);
  return { nodes, leaves, depth: deepest };
}

/** Pratt's certificate: a tree of smaller primes that proves a prime is prime. */
export function ProofOfPrimality() {
  const [typed, setTyped] = useState('2^61-1');
  const parsed = useMemo(() => {
    const r = parseBig(typed, 30);
    if ('error' in r) return { why: r.error };
    if (r.value < BigInt(3)) return { why: 'use 3 or more' };
    const c = certify(r.value);
    return 'why' in c ? { why: c.why === 'composite' ? 'that is not prime, so it has no certificate' : 'the number before it is too hard to factor here' } : { c };
  }, [typed]);
  const [held, setHeld] = useState<Certificate>(() => certify(BigInt(2) ** BigInt(61) - BigInt(1)) as Certificate);
  const [pick, setPick] = useState(0);
  const type = (s: string) => { setTyped(s); const r = parseBig(s, 30); if ('value' in r && r.value > BigInt(2)) { const c = certify(r.value); if (!('why' in c)) { setHeld(c); setPick(0); } } };
  const tree = useMemo(() => layout(held), [held]);
  const at = clamp(pick, 0, tree.nodes.length - 1);
  const { c } = tree.nodes[at];
  const powers = checkCertificate(held) ?? 0;
  const spot = (n: Placed, w: number, h: number) => [18 + (n.x / tree.leaves) * (w - 36), tree.depth ? 34 + (n.depth / tree.depth) * (h - 68) : h / 2] as const;
  return (
    <DemoFrame>
      <Board>
        <Caption>Each number is prime because of the ones hanging from it. Touch one to see why.</Caption>
        <Stage
          height="clamp(280px, 46vw, 390px)"
          label={`A tree of ${tree.nodes.length} primes proving that ${held.p} is prime. Chosen: ${c.p}.`}
          deps={[tree, at]}
          onDrag={(p) => { let best = 0; tree.nodes.forEach((n, i) => { const d = (m: Placed) => { const [x, y] = spot(m, p.w, p.h); return Math.hypot(x - p.x, y - p.y); }; if (d(n) < d(tree.nodes[best])) best = i; }); setPick(best); }}
          onNudge={(r, u) => setPick(u > 0 ? Math.max(0, tree.nodes[at].from) : u < 0 ? Math.max(at, tree.nodes.findIndex((n) => n.from === at)) : clamp(at + r, 0, tree.nodes.length - 1))}
          draw={(ctx, w, h) => {
            const used: { x: number; y: number; half: number }[] = [];
            tree.nodes.forEach((n) => {
              if (n.from < 0) return;
              const [x0, y0] = spot(tree.nodes[n.from], w, h);
              const [x1, y1] = spot(n, w, h);
              ctx.beginPath();
              ctx.moveTo(x0, y0);
              ctx.bezierCurveTo(x0, (y0 + y1) / 2, x1, (y0 + y1) / 2, x1, y1);
              ctx.strokeStyle = n.from === at ? INK.prime : INK.faint;
              ctx.lineWidth = n.from === at ? 3 : 1.5;
              ctx.stroke();
            });
            // The chosen node and its neighbours get their labels first; others only where there is room.
            const order = tree.nodes.map((_, i) => i).sort((a, b) => rank(a) - rank(b));
            function rank(i: number) { return i === at ? 0 : tree.nodes[i].from === at ? 1 : 2 + tree.nodes[i].depth; }
            tree.nodes.forEach((n, i) => dot(ctx, ...spot(n, w, h), i === at ? 9 : 6, i === at ? INK.prime : n.c.below.length ? INK.other : INK.good, INK.background));
            for (const i of order) {
              const [x, y] = spot(tree.nodes[i], w, h);
              const s = showBig(tree.nodes[i].c.p, 26);
              const half = s.length * 3.7;
              const lx = clamp(x, half + 2, w - half - 2);
              if (used.some((q) => Math.abs(q.y - y) < 14 && Math.abs(q.x - lx) < q.half + half + 5)) continue;
              used.push({ x: lx, y, half });
              text(ctx, s, lx, tree.nodes[i].depth ? y + 18 : y - 17, { size: 12, mono: true, halo: true, colour: i === at ? INK.prime : INK.text });
            }
            if (!tree.depth) segment(ctx, w / 2, h / 2, w / 2, h / 2, alpha(INK.white, 0));
          }}
        />
        <Key items={[[INK.other, 'needs smaller primes'], [INK.good, 'needs only the prime 2']]} />
        <div className="space-y-2 rounded-lg p-3 text-sm" style={{ background: INK.panel }}>
          {c.p === BigInt(2) ? <p>2 is prime.</p> : (
            <>
              <p className="[overflow-wrap:anywhere]"><span className="font-mono" style={{ color: INK.prime }}>{showBig(c.p)}</span> less 1 is <span className="font-mono"><Factors of={c.factors} colour={INK.other} /></span></p>
              <ul className="space-y-1 font-mono text-xs [overflow-wrap:anywhere]">
                <li>{showBig(c.root)} to the power p − 1 leaves <span style={{ color: INK.good }}>{showBig(powModB(c.root, c.p - BigInt(1), c.p))}</span></li>
                {c.factors.map((f) => <li key={f.p.toString()}>{showBig(c.root)} to the power (p − 1) / {showBig(f.p)} leaves <span style={{ color: INK.prime }}>{showBig(powModB(c.root, (c.p - BigInt(1)) / f.p, c.p))}</span>, not 1</li>)}
              </ul>
              <p className="text-xs" style={{ color: INK.dim }}>So the powers of {showBig(c.root)} do not repeat before step p − 1. That gives p − 1 different remainders, all sharing no factor with p, and only a prime has that many.</p>
            </>
          )}
        </div>
        <Readings>
          <Reading name="Digits">{held.p.toString().length}</Reading>
          <Reading name="Primes in the tree">{tree.nodes.length}</Reading>
          <Reading name="Powers to check" colour={INK.good}>{powers}</Reading>
          <Reading name="Levels">{tree.depth + 1}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Primes to prove" value={typed} options={PRESETS} onValueChange={type} />
        <TextField label="Or type a prime, up to 30 digits" value={typed} onChange={type} error={parsed.why ?? null} />
        <DemoCallout tone="emerald">
          {`This tree proves that ${showBig(held.p)} is prime. ${plural(powers, 'power')} would convince a sceptic, who need not trust how the tree was found${held.factors.length > 1 ? `: only that ${list(held.factors.slice(0, 3).map((f) => showBig(f.p, 14)))}${held.factors.length > 3 ? ` and ${count(held.factors.length - 3)} more` : ''} really do multiply up to one less` : ''}.`}
        </DemoCallout>
        <DemoNote>Finding the tree means factoring p − 1, which can be hard. Checking it is always quick. Vaughan Pratt used this in 1975 to show that primality has short proofs.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
