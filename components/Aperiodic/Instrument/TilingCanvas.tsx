'use client';

/**
 * The tiling instrument.
 *
 * One canvas, reused by every lesson in the module, gaining a capability each
 * time rather than being replaced by a new demo. What it draws is the H/T/P/F
 * metatile patch from `lib/aperiodic/hierarchy.ts`, and what makes it worth
 * learning is that the hierarchy is not hidden: colour by generation and the
 * supertiles appear, click a tile and it names the chain of supertiles it
 * belongs to at every level.
 *
 * Four decisions about performance are worth recording, because they are what
 * the measurements forced.
 *
 * *Culling is hierarchical.* Tiles are never iterated. The renderer descends the
 * substitution tree from the seed and abandons any subtree whose extent misses
 * the viewport, so the cost tracks what is on screen and not what was built. At
 * generation 6 a view a twentieth of the patch wide draws 523 tiles and examines
 * 969 tree nodes; the whole patch draws 221,499.
 *
 * *Paths are built as text, not by calling into the canvas per vertex.* This is
 * the one that matters, and an earlier version of this file got it badly wrong.
 * `Path2D.moveTo` and `lineTo` cross the JavaScript-to-C++ boundary on every
 * call, and measured in Chrome that costs about 7 microseconds each — so the
 * full generation-6 frame, two million vertices, spent **47.6 seconds** building
 * its paths and froze the tab outright. Assembling the same geometry as an SVG
 * path string and handing it to `new Path2D(text)` moves the per-vertex work
 * into a single native parse. Measured on the same frame: 45 times faster, and
 * the rendered pixels are identical, checked by comparing every pixel of a
 * 900 by 460 canvas drawn both ways.
 *
 * The figures this file used to quote — 27.4 ms for that same frame — were
 * measured under jsdom, where `Path2D` is an inert stub. They timed the tree
 * walk and nothing else, which is why a frame the tests called cheap took most
 * of a minute in a browser. Measured in Chrome instead, at a 900 by 460 canvas,
 * building the tile paths now costs about 2.6 microseconds a tile and scales
 * linearly:
 *
 *     727 tiles    3.7 ms      35,317 tiles   107 ms
 *   5,104 tiles   17.4 ms     127,953 tiles   334 ms
 *  17,805 tiles   54.6 ms     242,962 tiles   645 ms
 *
 * So every generation up to 5 redraws inside a frame or two at any zoom, and
 * only generation 6 seen whole — a quarter of a million tiles, each about two
 * pixels across — costs a noticeable pause. `MAX_GENERATIONS` is set with that
 * in mind.
 *
 * *One path per colour, not one per tile.* Tiles are accumulated into one buffer
 * per colour class, so a frame is at most sixteen fills — four metatile types
 * times four shades, in the mode that uses the most — whatever the tile count.
 * Buffers are materialised and filled every `PATH_CHUNK_TILES` tiles so the
 * strings never grow past a few megabytes.
 *
 * *A dragged frame reuses the last one.* The renderer times itself, and when a
 * full frame costs more than one frame at 60 Hz it shows the previous frame's
 * bitmap under the new transform for the duration of the gesture, redrawing
 * properly when the gesture ends.
 *
 * Generation is capped at 6 (see `MAX_GENERATIONS`); generation 7 is correct and
 * not offered, because it takes about 0.7 s to build and 25 MB to hold.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  METATILE_EDGE_LABELS,
  METATILE_OUTLINES,
  METATILES,
  placePoints,
  toCartesian,
  type EdgeLabel,
  type Metatile,
  type Rotation,
} from '@/lib/aperiodic/metatiles';
import {
  TYPE_BY_INDEX,
  buildPatch,
  descendantRange,
  loopsToPolygons,
  locate,
  supertileOutline,
  tileBounds,
  visitLevel,
  visitTiles,
  type Bounds,
  type HierarchyLink,
  type TilingPatch,
} from '@/lib/aperiodic/hierarchy';
import {
  MAX_GENERATIONS,
  useTilingState,
  type ColourMode,
  type OverlayName,
  type TilingCapabilities,
  type TilingState,
  type ViewTransform,
} from './useTilingState';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/* ------------------------------------------------------------------ */
/* Palette                                                             */
/* ------------------------------------------------------------------ */

const BACKGROUND = '#140d02';
const ACCENT = '#f59e0b';

/** One colour per metatile. Amber leads because it is the module's accent. */
const TYPE_COLOURS: Record<Metatile, string> = {
  H: '#f59e0b',
  T: '#fb7185',
  P: '#38bdf8',
  F: '#a3e635',
};

/** Six hues, one per sixth of a turn, since every rotation here is a multiple of 60. */
const ROTATION_COLOURS = Array.from(
  { length: 6 },
  (_, k) => `hsl(${(38 + k * 60) % 360} 78% 58%)`,
);

/**
 * H is the only metatile that contains a reflected hat — the fact that makes
 * `reflectedHatRatio()` come out as phi^4 — so this mode is a two-colour split
 * on H against everything else.
 */
const REFLECTION_COLOURS = { carrier: '#f59e0b', plain: '#6b6152' };

const FLAT_COLOUR = '#8a6a2f';

const EDGE_LABEL_COLOURS: Record<EdgeLabel, string> = {
  A: '#ef4444',
  B: '#3b82f6',
  X: '#22c55e',
  F: '#ec4899',
  L: '#cbd5e1',
};

/** Lightness steps used to separate neighbouring supertiles of the same type. */
const HIERARCHY_SHADES = [0.55, 0.85, 1.15, 1.4];

function shade(hex: string, factor: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r * factor)} ${clamp(g * factor)} ${clamp(b * factor)})`;
}

function colourKey(mode: ColourMode, type: number, rotation: number, markType: number, markIndex: number): number {
  switch (mode) {
    case 'type':
      return type;
    case 'orientation':
      return rotation;
    case 'reflection':
      return type === 0 ? 1 : 0;
    case 'hierarchy':
      return markType * HIERARCHY_SHADES.length + (markIndex % HIERARCHY_SHADES.length);
    case 'flat':
    default:
      return 0;
  }
}

function colourFor(mode: ColourMode, key: number): string {
  switch (mode) {
    case 'type':
      return TYPE_COLOURS[TYPE_BY_INDEX[key]];
    case 'orientation':
      return ROTATION_COLOURS[key];
    case 'reflection':
      return key === 1 ? REFLECTION_COLOURS.carrier : REFLECTION_COLOURS.plain;
    case 'hierarchy': {
      const type = Math.floor(key / HIERARCHY_SHADES.length);
      return shade(TYPE_COLOURS[TYPE_BY_INDEX[type]], HIERARCHY_SHADES[key % HIERARCHY_SHADES.length]);
    }
    case 'flat':
    default:
      return FLAT_COLOUR;
  }
}

const MODE_LABELS: Record<ColourMode, string> = {
  type: 'metatile',
  orientation: 'orientation',
  reflection: 'reflected hat',
  hierarchy: 'generation',
  flat: 'flat',
};

const OVERLAY_LABELS: Record<OverlayName, string> = {
  supertiles: 'supertile outlines',
  matchingRules: 'edge labels',
  corners: 'marked corners',
};

/* ------------------------------------------------------------------ */
/* Drawing                                                             */
/* ------------------------------------------------------------------ */

const SQRT3_OVER_2 = Math.sqrt(3) / 2;

interface Frame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  patch: TilingPatch;
  view: ViewTransform;
  state: TilingState;
  selection: HierarchyLink[] | null;
  outlineCache: Map<string, number[][]>;
}

interface FrameStats {
  tiles: number;
  nodes: number;
  milliseconds: number;
  truncated: boolean;
}

/** World-space rectangle currently on screen. */
function viewport(width: number, height: number, view: ViewTransform): Bounds {
  const halfW = width / (2 * view.scale);
  const halfH = height / (2 * view.scale);
  return {
    minX: view.x - halfW,
    maxX: view.x + halfW,
    minY: view.y - halfH,
    maxY: view.y + halfH,
  };
}

/**
 * Decimal places kept when a coordinate becomes path text.
 *
 * World coordinates reach about 2,700 at generation 6, so three decimals is
 * roughly a thousandth of a world unit — well under a thousandth of a pixel at
 * every scale the instrument allows, and short enough to keep the strings small.
 */
const COORD_DECIMALS = 3;

/**
 * How many tiles are buffered as text before being turned into a `Path2D` and
 * filled.
 *
 * Purely a memory bound: a full generation-6 frame written as one string would
 * be some 34 million characters, and this keeps the peak near four megabytes
 * instead. Flushing costs one extra fill per colour class per chunk, which is
 * nothing beside what it saves.
 */
const PATH_CHUNK_TILES = 25000;

/** A tile drawn smaller than this many pixels gets no separating stroke. */
const STROKE_THRESHOLD_PX = 3.5;
/** Edge labels are illegible below this, so the overlay stands down. */
const EDGE_LABEL_THRESHOLD_PX = 14;
/**
 * How many level-0 tiles one frame will trace outlines through.
 *
 * Tracing walks every tile under a supertile and cancels shared lattice edges:
 * 5,104 tiles — a level-4 supertile — measured 6.8 ms. Twenty thousand is about
 * a quarter of a second in the worst case, paid once because the result is
 * cached, and it means the outline overlay quietly declines to trace supertiles
 * that big rather than freezing on them.
 */
const OUTLINE_BUDGET = 20000;

function drawFrame(frame: Frame): FrameStats {
  const { ctx, width, height, dpr, patch, view, state, selection } = frame;
  const started = performance.now();

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, width, height);

  // Draw in world coordinates with y pointing up, so the shapes are the
  // mathematics and not a screen-space copy of it.
  ctx.setTransform(
    view.scale * dpr,
    0,
    0,
    -view.scale * dpr,
    (width / 2 - view.x * view.scale) * dpr,
    (height / 2 + view.y * view.scale) * dpr,
  );

  const view2d = viewport(width, height, view);
  const mode = state.colourMode;
  const markLevel = Math.min(state.hierarchyLevel, patch.generations);

  // One text buffer per colour class, materialised into a Path2D on each flush.
  const buffers = new Map<number, string[]>();
  let buffered = 0;
  let flushes = 0;

  const materialise = (): Map<number, Path2D> => {
    const paths = new Map<number, Path2D>();
    for (const [key, parts] of buffers) {
      if (parts.length > 0) paths.set(key, new Path2D(parts.join('')));
    }
    return paths;
  };
  const fillAll = (paths: Map<number, Path2D>): void => {
    for (const [key, path] of paths) {
      ctx.fillStyle = colourFor(mode, key);
      ctx.fill(path);
    }
  };

  const result = visitTiles(
    patch,
    (tile) => {
      const key = colourKey(mode, tile.type, tile.rotation, tile.markType, tile.markIndex);
      let parts = buffers.get(key);
      if (!parts) {
        parts = [];
        buffers.set(key, parts);
      }
      const outline = METATILE_OUTLINES[TYPE_BY_INDEX[tile.type]];
      const placed = placePoints(outline, tile.rotation as Rotation, tile.a, tile.b);
      let d = '';
      for (let i = 0; i < placed.length; i++) {
        const x = placed[i][0] * SQRT3_OVER_2;
        const y = placed[i][0] * 0.5 + placed[i][1];
        d += `${i === 0 ? 'M' : 'L'}${x.toFixed(COORD_DECIMALS)},${y.toFixed(COORD_DECIMALS)}`;
      }
      parts.push(`${d}Z`);
      buffered++;
      if (buffered >= PATH_CHUNK_TILES) {
        fillAll(materialise());
        buffers.clear();
        buffered = 0;
        flushes++;
      }
    },
    { view: view2d, markLevel },
  );

  const paths = materialise();
  fillAll(paths);

  // One stroke pass over the same paths separates the tiles without a per-tile
  // call. Below a few pixels a stroke would swallow the tile, so it is dropped —
  // and a frame big enough to have been flushed is necessarily far below that
  // threshold, so the final batch is the whole frame whenever strokes are drawn.
  if (view.scale > STROKE_THRESHOLD_PX && flushes === 0) {
    ctx.lineWidth = 1 / view.scale;
    ctx.strokeStyle = 'rgba(20, 13, 2, 0.7)';
    ctx.lineJoin = 'round';
    for (const path of paths.values()) ctx.stroke(path);
  }

  if (state.overlays.matchingRules && view.scale > EDGE_LABEL_THRESHOLD_PX) {
    drawEdgeLabels(frame, view2d);
  }
  if (state.overlays.supertiles) {
    drawSupertileOutlines(frame, view2d, markLevel);
  }
  if (state.overlays.corners) {
    drawMarkedCorners(frame, view2d, markLevel);
  }
  if (selection) {
    drawSelection(frame, selection);
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return {
    tiles: result.tiles,
    nodes: result.visited,
    truncated: result.truncated,
    milliseconds: performance.now() - started,
  };
}

function drawEdgeLabels(frame: Frame, view2d: Bounds): void {
  const { ctx, patch, view } = frame;
  const byLabel = new Map<EdgeLabel, string[]>();
  visitTiles(
    patch,
    (tile) => {
      const type = TYPE_BY_INDEX[tile.type];
      const placed = placePoints(METATILE_OUTLINES[type], tile.rotation as Rotation, tile.a, tile.b);
      const labels = METATILE_EDGE_LABELS[type];
      for (let i = 0; i < placed.length; i++) {
        const label = labels[i];
        let parts = byLabel.get(label);
        if (!parts) {
          parts = [];
          byLabel.set(label, parts);
        }
        const p = placed[i];
        const q = placed[(i + 1) % placed.length];
        parts.push(
          `M${(p[0] * SQRT3_OVER_2).toFixed(COORD_DECIMALS)},${(p[0] * 0.5 + p[1]).toFixed(COORD_DECIMALS)}` +
            `L${(q[0] * SQRT3_OVER_2).toFixed(COORD_DECIMALS)},${(q[0] * 0.5 + q[1]).toFixed(COORD_DECIMALS)}`,
        );
      }
    },
    { view: view2d, maxTiles: 4000 },
  );
  ctx.lineWidth = 2.5 / view.scale;
  ctx.lineCap = 'round';
  for (const [label, parts] of byLabel) {
    ctx.strokeStyle = EDGE_LABEL_COLOURS[label];
    ctx.stroke(new Path2D(parts.join('')));
  }
  ctx.lineCap = 'butt';
}

/** Cached because tracing an outline costs what the supertile costs. */
function outlineFor(frame: Frame, level: number, index: number): number[][] | null {
  if (level < 1) return null;
  const { start, end } = descendantRange(frame.patch, level, index);
  if (end - start > OUTLINE_BUDGET && !frame.outlineCache.has(`${level}:${index}`)) return null;
  const key = `${level}:${index}`;
  const cached = frame.outlineCache.get(key);
  if (cached) return cached;
  const loops = loopsToPolygons(supertileOutline(frame.patch, level, index)).map((loop) =>
    loop.flatMap((p) => [p.x, p.y]),
  );
  frame.outlineCache.set(key, loops);
  return loops;
}

/** The same loops as SVG path text, for the reasons at the top of the file. */
function textFromFlatLoops(loops: number[][]): string {
  let d = '';
  for (const loop of loops) {
    for (let i = 0; i < loop.length; i += 2) {
      d += `${i === 0 ? 'M' : 'L'}${loop[i].toFixed(COORD_DECIMALS)},${loop[i + 1].toFixed(COORD_DECIMALS)}`;
    }
    d += 'Z';
  }
  return d;
}

function pathFromFlatLoops(loops: number[][]): Path2D {
  return new Path2D(textFromFlatLoops(loops));
}

function drawSupertileOutlines(frame: Frame, view2d: Bounds, level: number): void {
  const { ctx, patch, view } = frame;
  if (level < 1) return;
  const parts: string[] = [];
  let traced = 0;
  visitLevel(
    patch,
    level,
    (index) => {
      // The budget is on tiles walked, not supertiles drawn: one level-5
      // supertile costs as much as ten thousand level-1 ones.
      if (traced >= OUTLINE_BUDGET) return;
      const { start, end } = descendantRange(patch, level, index);
      const loops = outlineFor(frame, level, index);
      if (!loops) return;
      traced += end - start;
      parts.push(textFromFlatLoops(loops));
    },
    view2d,
  );
  const path = new Path2D(parts.join(''));
  ctx.lineWidth = 2 / view.scale;
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.85)';
  ctx.lineJoin = 'round';
  ctx.stroke(path);
}

function drawMarkedCorners(frame: Frame, view2d: Bounds, level: number): void {
  const { ctx, patch, view } = frame;
  const radius = 3 / view.scale;
  const path = new Path2D();
  let drawn = 0;
  visitLevel(
    patch,
    level,
    (index) => {
      if (drawn >= 400) return;
      drawn++;
      const data = patch.levels[level];
      const x = data.a[index] * SQRT3_OVER_2;
      const y = data.a[index] * 0.5 + data.b[index];
      for (const corner of patch.cornerPolygon(level, data.type[index], data.rotation[index])) {
        path.moveTo(corner.x + x + radius, corner.y + y);
        path.arc(corner.x + x, corner.y + y, radius, 0, Math.PI * 2);
      }
    },
    view2d,
  );
  ctx.fillStyle = '#fffbeb';
  ctx.fill(path);
}

function drawSelection(frame: Frame, chain: HierarchyLink[]): void {
  const { ctx, view } = frame;
  const tile = chain[0];
  const placed = placePoints(
    METATILE_OUTLINES[tile.type],
    tile.rotation,
    tile.a,
    tile.b,
  ).map(toCartesian);

  // The supertiles it belongs to, faintest at the top of the chain. The
  // outermost few are past the tracing budget at high generations, and
  // `outlineFor` returns null for them rather than stalling.
  for (let level = chain.length - 1; level >= 1; level--) {
    const loops = outlineFor(frame, chain[level].level, chain[level].index);
    if (!loops) continue;
    ctx.lineWidth = (1 + level) / view.scale;
    ctx.strokeStyle = `rgba(245, 158, 11, ${0.25 + 0.5 / level})`;
    ctx.stroke(pathFromFlatLoops(loops));
  }

  const path = new Path2D();
  placed.forEach((p, i) => (i === 0 ? path.moveTo(p.x, p.y) : path.lineTo(p.x, p.y)));
  path.closePath();
  ctx.fillStyle = 'rgba(255, 251, 235, 0.85)';
  ctx.fill(path);
  ctx.lineWidth = 2 / view.scale;
  ctx.strokeStyle = ACCENT;
  ctx.stroke(path);
}

/* ------------------------------------------------------------------ */
/* The component                                                       */
/* ------------------------------------------------------------------ */

interface TilingCanvasProps {
  capabilities?: TilingCapabilities;
  defaults?: Partial<TilingState>;
  maxGenerations?: number;
  height?: number;
  /** Share the key across lessons so the reader's view carries over. */
  storageKey?: string;
  persist?: boolean;
  caption?: React.ReactNode;
  showStats?: boolean;
}

export function TilingCanvas({
  capabilities,
  defaults,
  maxGenerations = MAX_GENERATIONS,
  height = 460,
  storageKey,
  persist,
  caption,
  showStats = true,
}: TilingCanvasProps) {
  const { state, hydrated, set, setView, toggleOverlay, reset, capabilities: caps } = useTilingState({
    capabilities,
    defaults,
    maxGenerations,
    storageKey,
    persist,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snapshotRef = useRef<HTMLCanvasElement | null>(null);
  const snapshotViewRef = useRef<ViewTransform | null>(null);
  const outlineCacheRef = useRef(new Map<string, number[][]>());
  const lastFrameMsRef = useRef(0);
  const gestureRef = useRef<{ pointers: Map<number, { x: number; y: number }>; moved: boolean; pinch: number | null }>(
    { pointers: new Map(), moved: false, pinch: null },
  );
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** True while a gesture is showing the previous frame instead of a new one. */
  const coastingRef = useRef(false);

  const [size, setSize] = useState({ width: 0, height });
  const [selection, setSelection] = useState<HierarchyLink[] | null>(null);
  const [stats, setStats] = useState<FrameStats | null>(null);

  const patch = useMemo(() => {
    const generations = Math.min(state.generations, maxGenerations);
    return buildPatch(state.seed, generations);
  }, [state.seed, state.generations, maxGenerations]);

  const patchExtent = useMemo(() => tileBounds(patch), [patch]);

  // A new patch invalidates everything that referred to the old one's indices.
  useEffect(() => {
    outlineCacheRef.current.clear();
    setSelection(null);
    snapshotViewRef.current = null;
  }, [patch]);

  // Size the canvas to its container.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0].contentRect;
      setSize({ width: Math.max(1, Math.round(rect.width)), height });
    });
    observer.observe(container);
    setSize({ width: Math.max(1, Math.round(container.clientWidth)), height });
    return () => observer.disconnect();
  }, [height]);

  const fitToView = useCallback(() => {
    if (size.width < 2) return;
    const w = patchExtent.maxX - patchExtent.minX;
    const h = patchExtent.maxY - patchExtent.minY;
    if (!(w > 0) || !(h > 0)) return;
    const scale = Math.min(size.width / (w * 1.06), size.height / (h * 1.06));
    setView({
      x: (patchExtent.minX + patchExtent.maxX) / 2,
      y: (patchExtent.minY + patchExtent.maxY) / 2,
      scale,
    });
  }, [patchExtent, size, setView]);

  // A view is needed before anything can be drawn, and the stored one may be
  // from a different patch, so a first fit happens whenever there is none.
  useEffect(() => {
    if (!hydrated || state.view) return;
    fitToView();
  }, [hydrated, state.view, fitToView]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !state.view || size.width < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(size.width * dpr) || canvas.height !== Math.round(size.height * dpr)) {
      canvas.width = Math.round(size.width * dpr);
      canvas.height = Math.round(size.height * dpr);
    }
    const frameStats = drawFrame({
      ctx,
      width: size.width,
      height: size.height,
      dpr,
      patch,
      view: state.view,
      state,
      selection,
      outlineCache: outlineCacheRef.current,
    });
    lastFrameMsRef.current = frameStats.milliseconds;
    setStats(frameStats);

    // Keep a copy so a gesture can reuse it instead of redrawing.
    let snapshot = snapshotRef.current;
    if (!snapshot) {
      snapshot = document.createElement('canvas');
      snapshotRef.current = snapshot;
    }
    if (snapshot.width !== canvas.width || snapshot.height !== canvas.height) {
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
    }
    const snapshotCtx = snapshot.getContext('2d');
    if (snapshotCtx) {
      snapshotCtx.setTransform(1, 0, 0, 1, 0, 0);
      snapshotCtx.clearRect(0, 0, snapshot.width, snapshot.height);
      snapshotCtx.drawImage(canvas, 0, 0);
      snapshotViewRef.current = { ...state.view };
    }
  }, [patch, size, state, selection]);

  useEffect(() => {
    // While a gesture is coasting on the last frame's bitmap, the view changes
    // on every pointer move and a full redraw here would undo the whole point.
    if (coastingRef.current) return;
    render();
  }, [render]);

  /** Reproject the last full frame under a new view. Costs one drawImage. */
  const renderFromSnapshot = useCallback(
    (view: ViewTransform) => {
      const canvas = canvasRef.current;
      const snapshot = snapshotRef.current;
      const from = snapshotViewRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx || !snapshot || !from) return false;
      const dpr = canvas.width / size.width;
      const ratio = view.scale / from.scale;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = BACKGROUND;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // The world point at the old centre lands here under the new view.
      const cx = (from.x - view.x) * view.scale * dpr + canvas.width / 2;
      const cy = canvas.height / 2 - (from.y - view.y) * view.scale * dpr;
      ctx.setTransform(ratio, 0, 0, ratio, cx - (canvas.width / 2) * ratio, cy - (canvas.height / 2) * ratio);
      ctx.drawImage(snapshot, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      return true;
    },
    [size.width],
  );

  const scheduleIdleRender = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      idleTimerRef.current = null;
      coastingRef.current = false;
      render();
    }, 130);
  }, [render]);

  const applyView = useCallback(
    (next: ViewTransform, interacting: boolean) => {
      // Only coast when a full frame costs more than one at 60 Hz. Up to
      // generation 5, and at generation 6 whenever the view is zoomed in at all,
      // it does not, and the canvas simply redraws.
      if (interacting && lastFrameMsRef.current > 16 && renderFromSnapshot(next)) {
        coastingRef.current = true;
        scheduleIdleRender();
      }
      setView(next);
    },
    [renderFromSnapshot, scheduleIdleRender, setView],
  );

  const toWorld = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas || !state.view) return null;
      const rect = canvas.getBoundingClientRect();
      return {
        x: state.view.x + (clientX - rect.left - rect.width / 2) / state.view.scale,
        y: state.view.y - (clientY - rect.top - rect.height / 2) / state.view.scale,
      };
    },
    [state.view],
  );

  /* -------------------------------------------------------------- */
  /* Pointer handling                                                */
  /* -------------------------------------------------------------- */

  const onPointerDown = useCallback((event: React.PointerEvent<HTMLCanvasElement>) => {
    const gesture = gestureRef.current;
    gesture.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    gesture.moved = false;
    gesture.pinch = null;
    event.currentTarget.setPointerCapture(event.pointerId);
  }, []);

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      const gesture = gestureRef.current;
      const previous = gesture.pointers.get(event.pointerId);
      if (!previous || !state.view) return;
      gesture.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      const points = Array.from(gesture.pointers.values());
      if (points.length >= 2 && caps.zoom) {
        const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
        if (gesture.pinch && distance > 0) {
          const factor = distance / gesture.pinch;
          applyView({ ...state.view, scale: clampScale(state.view.scale * factor) }, true);
        }
        gesture.pinch = distance;
        gesture.moved = true;
        return;
      }

      if (!caps.pan) return;
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;
      if (Math.abs(dx) + Math.abs(dy) > 0) gesture.moved = true;
      applyView(
        {
          ...state.view,
          x: state.view.x - dx / state.view.scale,
          y: state.view.y + dy / state.view.scale,
        },
        true,
      );
    },
    [applyView, caps.pan, caps.zoom, state.view],
  );

  const onPointerUp = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      const gesture = gestureRef.current;
      gesture.pointers.delete(event.pointerId);
      if (gesture.pointers.size < 2) gesture.pinch = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      if (gesture.moved) {
        if (coastingRef.current) scheduleIdleRender();
        return;
      }
      if (!caps.inspect) return;
      const world = toWorld(event.clientX, event.clientY);
      if (!world) return;
      const chain = locate(patch, world);
      setSelection(chain);
    },
    [caps.inspect, patch, scheduleIdleRender, toWorld],
  );

  // Wheel has to be a non-passive listener or the page scrolls under the zoom.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !caps.zoom) return;
    const handler = (event: WheelEvent) => {
      if (!state.view) return;
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const px = event.clientX - rect.left - rect.width / 2;
      const py = event.clientY - rect.top - rect.height / 2;
      const worldX = state.view.x + px / state.view.scale;
      const worldY = state.view.y - py / state.view.scale;
      const factor = Math.exp(-event.deltaY * 0.0015);
      const scale = clampScale(state.view.scale * factor);
      // Keep the point under the cursor fixed.
      applyView({ x: worldX - px / scale, y: worldY + py / scale, scale }, true);
    };
    canvas.addEventListener('wheel', handler, { passive: false });
    return () => canvas.removeEventListener('wheel', handler);
  }, [applyView, caps.zoom, state.view]);

  useEffect(
    () => () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      snapshotRef.current = null;
      coastingRef.current = false;
    },
    [],
  );

  /* -------------------------------------------------------------- */
  /* Controls                                                        */
  /* -------------------------------------------------------------- */

  const allowedModes = caps.colouring === false ? [] : caps.colouring;
  const allowedOverlays = caps.overlays === false ? [] : caps.overlays;

  return (
    <div className="rounded-xl border border-amber-900/40 overflow-hidden bg-[#140d02]">
      <div ref={containerRef} className="relative w-full">
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height }}
          className="block w-full touch-none cursor-grab active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
          {legendFor(state.colourMode).map((entry) => (
            <span
              key={entry.label}
              className="flex items-center gap-1.5 rounded-md bg-black/50 px-2 py-1 text-[10px] font-medium text-amber-50"
            >
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: entry.colour }} />
              {entry.label}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-3 border-t border-amber-900/40 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={fitToView}>
            Fit to view
          </ActionButton>
          {caps.seed && (
            <div className="flex items-center gap-1">
              <span className="text-[10px] uppercase tracking-wide text-amber-200/60">seed</span>
              {METATILES.map((type) => (
                <ToggleButton
                  pressed={state.seed === type}
                  onPressedChange={() => set('seed', type)}
                  key={type}
                  className="font-mono"
                >
                  {type}
                </ToggleButton>
              ))}
            </div>
          )}
          {caps.generations && (
            <label className="flex items-center gap-2 text-[10px] uppercase tracking-wide text-amber-200/60">
              generations
              <RangeInput
                min={0}
                max={maxGenerations}
                value={state.generations}
                onChange={(event) => set('generations', Number(event.target.value))}
                className="w-28"
              />
              <span className="w-4 font-mono text-xs text-amber-100">{state.generations}</span>
            </label>
          )}
          {caps.hierarchyLevel && state.generations > 0 && (
            <label className="flex items-center gap-2 text-[10px] uppercase tracking-wide text-amber-200/60">
              level
              <RangeInput
                min={1}
                max={Math.max(1, state.generations)}
                value={Math.max(1, state.hierarchyLevel)}
                onChange={(event) => set('hierarchyLevel', Number(event.target.value))}
                className="w-20"
              />
              <span className="w-3 font-mono text-xs text-amber-100">{state.hierarchyLevel}</span>
            </label>
          )}
          <ActionButton onClick={reset}>
            Reset
          </ActionButton>
        </div>

        {allowedModes.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] uppercase tracking-wide text-amber-200/60">colour by</span>
            {allowedModes.map((mode) => (
              <ToggleButton
                pressed={state.colourMode === mode}
                onPressedChange={() => set('colourMode', mode)}
                key={mode}
              >
                {MODE_LABELS[mode]}
              </ToggleButton>
            ))}
          </div>
        )}

        {allowedOverlays.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] uppercase tracking-wide text-amber-200/60">overlay</span>
            {allowedOverlays.map((name) => (
              <ToggleButton
                pressed={state.overlays[name]}
                onPressedChange={() => toggleOverlay(name)}
                key={name}
              >
                {OVERLAY_LABELS[name]}
              </ToggleButton>
            ))}
          </div>
        )}

        {selection && (
          <div className="rounded-lg bg-amber-500/10 p-3 text-xs text-amber-100">
            <span className="font-medium">
              {selection[0].type} tile at ({selection[0].a}, {selection[0].b}), turned{' '}
              {selection[0].rotation * 60}&deg;
            </span>
            <div className="mt-1 font-mono text-[11px] text-amber-200/80">
              {selection
                .map((link) => (link.level === 0 ? link.type : `${link.type}${subscript(link.level)}`))
                .join('  ⊂  ')}
            </div>
            <div className="mt-1 text-[11px] text-amber-200/60">
              inside a level-{patch.generations} {patch.seed} supertile of{' '}
              {patch.tileCount.toLocaleString()} tiles
            </div>
          </div>
        )}

        {showStats && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat value={patch.tileCount.toLocaleString()} label="tiles in the patch" />
            <Stat value={(stats?.tiles ?? 0).toLocaleString()} label="drawn this frame" />
            <Stat value={(stats?.nodes ?? 0).toLocaleString()} label="tree nodes touched" />
            <Stat value={`${(stats?.milliseconds ?? 0).toFixed(1)} ms`} label="frame time" />
          </div>
        )}

        {caption && <div className="text-xs text-amber-200/70">{caption}</div>}
        {caps.generations && maxGenerations >= MAX_GENERATIONS && (
          <p className="text-[11px] text-amber-200/50">
            Generations stop at {MAX_GENERATIONS}, which is {patch.seed === 'H' ? '242,962' : 'a few hundred thousand'} tiles.
            The substitution keeps going — generation 7 from an H is 1,667,659 — but building that
            takes about 0.7 s and 25 MB, so the instrument does not offer it.
          </p>
        )}
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-base font-bold text-amber-300">{value}</div>
      <div className="text-[10px] text-amber-200/50">{label}</div>
    </div>
  );
}

function clampScale(scale: number): number {
  return Math.max(0.02, Math.min(400, scale));
}

function subscript(level: number): string {
  return String(level)
    .split('')
    .map((d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])
    .join('');
}

function legendFor(mode: ColourMode): { label: string; colour: string }[] {
  switch (mode) {
    case 'type':
      return METATILES.map((type) => ({ label: type, colour: TYPE_COLOURS[type] }));
    case 'orientation':
      return ROTATION_COLOURS.map((colour, k) => ({ label: `${k * 60}°`, colour }));
    case 'reflection':
      return [
        { label: 'H — holds a reflected hat', colour: REFLECTION_COLOURS.carrier },
        { label: 'T, P, F — none', colour: REFLECTION_COLOURS.plain },
      ];
    case 'hierarchy':
      return METATILES.map((type) => ({
        label: `${type} supertile`,
        colour: TYPE_COLOURS[type],
      }));
    case 'flat':
    default:
      return [];
  }
}
