'use client';

/**
 * Demo 3, first tab: π₁ read off a gluing word. The polygon is drawn with its edges coloured and
 * arrowed by letter and its corners coloured by which point they become after gluing. Edge letters in
 * the spanning tree (dashed) shrink away; the others generate π₁, and the word itself is the one
 * relator. Below, the abelianisation H₁ and the order from Todd–Coxeter coset enumeration, or an
 * honest "gave up", with H₁ supplying the proof that the group is infinite.
 */
import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { formatWord } from '@/lib/poincare/groups';
import { formatSurfaceWord, parseSurfaceWord, type EdgeLabel } from '@/lib/poincare/surfaces';
import { surfaceGroup } from '@/lib/poincare/winding';
import { GLUE, INK, SERIES, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

const PRESETS = [
  { value: 'aa⁻¹', label: 'Sphere' },
  { value: 'aba⁻¹b⁻¹', label: 'Torus' },
  { value: 'abab⁻¹', label: 'Klein bottle' },
  { value: 'aa', label: 'Projective plane' },
  { value: 'aba⁻¹b⁻¹cdc⁻¹d⁻¹', label: 'Genus 2' },
  { value: 'abca⁻¹c⁻¹b⁻¹', label: 'Torus in disguise' },
  { value: 'abb⁻¹a⁻¹', label: 'Sphere in disguise' },
] as const;

const MAX_EDGES = 24;
const MAX_COSETS = 5000;

/** Draw the polygon: edges coloured by letter, arrowed by direction, dashed if in the spanning tree; corners by glued point. */
function drawPolygon(ctx: CanvasRenderingContext2D, width: number, height: number, edges: readonly EdgeLabel[], letters: string[], tree: string[], vertexClass: number[]) {
  const k = edges.length;
  const cx = width / 2;
  const cy = height / 2;
  const R = Math.min(width, height) / 2 - 34;
  const colourOf = (l: string) => GLUE[letters.indexOf(l) % GLUE.length];
  // Corner i sits before edge i. A 2-gon is drawn as a lens of two arcs.
  const corner = (i: number) => {
    if (k === 2) return { x: cx, y: cy + (i === 0 ? R : -R) };
    const a = Math.PI / 2 + Math.PI / k - (2 * Math.PI * i) / k;
    return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
  };
  ctx.save();
  // Fill.
  ctx.beginPath();
  if (k === 2) {
    ctx.ellipse(cx, cy, R * 0.62, R, 0, 0, 2 * Math.PI);
  } else {
    for (let i = 0; i < k; i++) {
      const p = corner(i);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
  }
  ctx.fillStyle = INK.surfaceSoft;
  ctx.fill();
  for (let i = 0; i < k; i++) {
    const e = edges[i];
    const a = corner(i);
    const b = corner((i + 1) % k);
    const colour = colourOf(e.letter);
    const inTree = tree.includes(e.letter);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 3;
    ctx.setLineDash(inTree ? [7, 6] : []);
    ctx.beginPath();
    // Midpoint and direction of travel along the boundary (corner i to corner i + 1).
    let mid: { x: number; y: number };
    let dir: { x: number; y: number };
    if (k === 2) {
      // Right half of the ellipse for edge 0 (bottom to top going anticlockwise on screen means up the right side), left for edge 1.
      const right = i === 0;
      ctx.ellipse(cx, cy, R * 0.62, R, 0, right ? Math.PI / 2 : -Math.PI / 2, right ? -Math.PI / 2 : Math.PI / 2, true);
      mid = { x: cx + (right ? R * 0.62 : -R * 0.62), y: cy };
      dir = { x: 0, y: right ? -1 : 1 };
    } else {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      dir = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    }
    ctx.stroke();
    ctx.setLineDash([]);
    // Arrowhead in the direction of the edge's arrow.
    const d = { x: dir.x * e.dir, y: dir.y * e.dir };
    const h = 9;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(mid.x + d.x * h, mid.y + d.y * h);
    ctx.lineTo(mid.x - d.x * h * 0.5 - d.y * h * 0.7, mid.y - d.y * h * 0.5 + d.x * h * 0.7);
    ctx.lineTo(mid.x - d.x * h * 0.5 + d.y * h * 0.7, mid.y - d.y * h * 0.5 - d.x * h * 0.7);
    ctx.closePath();
    ctx.fill();
    // Letter just outside the edge.
    const ox = mid.x - cx;
    const oy = mid.y - cy;
    const ol = Math.hypot(ox, oy) || 1;
    label(ctx, e.letter, mid.x + (ox / ol) * 16, mid.y + (oy / ol) * 16, colour, 'center', 'bold 14px ui-sans-serif, system-ui, sans-serif');
  }
  // Corners, coloured by the point they become.
  for (let i = 0; i < k; i++) {
    const p = corner(i);
    ctx.fillStyle = SERIES[(vertexClass[i] + 4) % SERIES.length];
    ctx.strokeStyle = INK.background;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function ReadTheWordPanel() {
  const [text, setText] = useState<string>('aba⁻¹b⁻¹');
  const parsed = useMemo(() => {
    const p = parseSurfaceWord(text);
    if ('error' in p) return p;
    if (p.edges.length > MAX_EDGES) return { error: `that word has ${p.edges.length} edges; keep it to ${MAX_EDGES} or fewer` };
    return p;
  }, [text]);
  const group = useMemo(() => ('error' in parsed ? null : surfaceGroup(parsed.edges, MAX_COSETS)), [parsed]);
  const edges = 'error' in parsed ? null : parsed.edges;
  const letters = useMemo(() => (edges ? [...new Set(edges.map((e) => e.letter))] : []), [edges]);

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!edges || !group) {
        label(ctx, 'Type a word in which each letter appears twice', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      drawPolygon(ctx, width, height, edges, letters, group.treeLetters, group.info.vertexClass);
    },
    [edges, group, letters],
  );

  const presetValue = PRESETS.find((p) => p.value === text)?.value ?? '';
  const pres = group?.presentation;
  const presentation = pres
    ? pres.generators.length === 0
      ? '⟨ | ⟩, the trivial group'
      : `⟨${pres.generators.join(', ')} | ${pres.relators.length ? formatWord(pres.relators[0], pres.generators) : ''}⟩`
    : '—';
  const order = group ? (group.order !== null ? String(group.order) : '∞') : '—';

  return (
    <>
      <canvas ref={ref} className="h-[300px] w-full" aria-label="The polygon with its edges labelled by the gluing word" />
      <DemoControls>
        <OptionGroup
          aria-label="Choose a surface"
          options={PRESETS.map((p) => ({ value: p.value as string, label: p.label }))}
          value={presetValue}
          onValueChange={setText}
        />
        <label className="block text-xs text-muted-foreground">
          Gluing word (each letter twice; write a⁻¹, a&apos; or A for an edge glued backwards)
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 font-mono text-base text-foreground"
          />
        </label>
        {'error' in parsed ? (
          <DemoCallout tone="rose">Not a gluing word: {parsed.error}.</DemoCallout>
        ) : group ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat label="surface" value={group.info.name} />
              <DemoStat label="Euler characteristic χ" value={group.info.euler < 0 ? `−${-group.info.euler}` : String(group.info.euler)} />
              <DemoStat label="H₁ (π₁ made commutative)" value={group.abelian} />
              <DemoStat label="order of π₁ (coset enumeration)" value={order} />
            </div>
            <div className="overflow-x-auto rounded-lg border bg-muted/30 p-3">
              <div className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">π₁ = ⟨generators | relator⟩</div>
              <div className="whitespace-nowrap font-mono text-base">{presentation}</div>
              <div className="mt-1 text-xs text-muted-foreground">
                {formatSurfaceWord(edges!)} has {letters.length} letter{letters.length === 1 ? '' : 's'}
                {group.treeLetters.length
                  ? `; ${group.treeLetters.join(', ')} ${group.treeLetters.length === 1 ? 'joins' : 'join'} different corners, so ${group.treeLetters.length === 1 ? 'it lies' : 'they lie'} in the spanning tree and shrink${group.treeLetters.length === 1 ? 's' : ''} away`
                  : '; every corner becomes one point, so every letter is a loop and a generator'}
                .
              </div>
            </div>
            {group.simplyConnected ? (
              <DemoCallout tone="emerald">π₁ is trivial: every loop on this surface shrinks to a point. The surface is simply connected, and it is a sphere.</DemoCallout>
            ) : group.order !== null ? (
              <DemoCallout tone="rose">
                π₁ has {group.order} elements, so it is not trivial: there is a loop that cannot be shrunk, though going round it {group.order} times can.
              </DemoCallout>
            ) : (
              <DemoCallout tone="rose">
                Coset enumeration gave up after {group.cosetsDefined.toLocaleString('en-GB')} cosets, which on its own proves nothing. But H₁ = {group.abelian} contains ℤ, and H₁ is a quotient of π₁, so π₁ is infinite and the
                surface is not simply connected.
              </DemoCallout>
            )}
          </>
        ) : null}
        <Legend>
          <Key colour={GLUE[0]}>edge a</Key>
          <Key colour={GLUE[1]}>edge b</Key>
          <Key colour={GLUE[2]}>edge c</Key>
          <Key colour={GLUE[0]} dashed>
            dashed: in the spanning tree
          </Key>
        </Legend>
        <DemoNote>
          Corners of the same colour are glued to the same point. The coset enumeration (Todd–Coxeter) counts the elements of the group from its presentation; it stops
          after {MAX_COSETS.toLocaleString('en-GB')} cosets, which is how an infinite group shows itself.
        </DemoNote>
      </DemoControls>
    </>
  );
}
