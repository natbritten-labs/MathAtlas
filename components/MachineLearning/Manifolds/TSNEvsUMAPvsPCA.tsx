'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildKnnGraph,
  CLUSTER_COLORS,
  generateClusters,
  initEmbedding,
  neighborEmbedStep,
  normalizeEmbedding,
  pca,
  pcaProject,
  type ClusterPoint,
  type EmbeddingState,
} from '@/lib/machine-learning/manifolds';
import { ActionButton } from '@/components/shared/DemoControls';

const PANEL_W = 280;
const PANEL_H = 280;
const NUM_CLUSTERS = 5;
const POINTS_PER_CLUSTER = 32;
const DIM = 10;

type MethodKey = 'pca' | 'tsne' | 'umap';

const METHOD_INFO: Record<MethodKey, { label: string; tagline: string }> = {
  pca: { label: 'PCA', tagline: 'linear · variance-maximizing' },
  tsne: { label: 't-SNE', tagline: 'nonlinear · neighborhood-preserving' },
  umap: { label: 'UMAP', tagline: 'nonlinear · local + global structure' },
};

interface MethodState {
  embedding: number[][];
  step: number;
}

export function TSNEvsUMAPvsPCA({ className = '' }: { className?: string }) {
  const pcaRef = useRef<HTMLCanvasElement>(null);
  const tsneRef = useRef<HTMLCanvasElement>(null);
  const umapRef = useRef<HTMLCanvasElement>(null);
  const canvasRefs = useMemo<Record<MethodKey, React.RefObject<HTMLCanvasElement | null>>>(
    () => ({ pca: pcaRef, tsne: tsneRef, umap: umapRef }),
    []
  );

  const [data] = useState<ClusterPoint[]>(() =>
    generateClusters(NUM_CLUSTERS, POINTS_PER_CLUSTER, DIM, 0.55, 11)
  );

  // Build everything that doesn't change after data is fixed.
  const features = useMemo(() => data.map((d) => d.features), [data]);
  const colors = useMemo(
    () => data.map((d) => CLUSTER_COLORS[d.cluster % CLUSTER_COLORS.length]),
    [data]
  );

  // PCA is one-shot — compute once and don't iterate.
  const pcaEmbedding = useMemo<number[][]>(() => {
    const result = pca(features, 2, 80);
    return normalizeEmbedding(features.map((p) => pcaProject(p, result)));
  }, [features]);

  // t-SNE-flavored neighborhood embedding state.
  const tsneNeighbors = useMemo(() => buildKnnGraph(features, 6), [features]);
  const umapNeighbors = useMemo(() => buildKnnGraph(features, 12), [features]);

  const [tsneState, setTsneState] = useState<MethodState>(() => ({
    embedding: initEmbedding(features.length, 21),
    step: 0,
  }));
  const [umapState, setUmapState] = useState<MethodState>(() => ({
    embedding: initEmbedding(features.length, 31),
    step: 0,
  }));

  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);

  const tsneStateRef = useRef(tsneState);
  const umapStateRef = useRef(umapState);
  tsneStateRef.current = tsneState;
  umapStateRef.current = umapState;

  // Animation loop: one neighborhood-embedding sweep per frame for both methods.
  useEffect(() => {
    if (!running) return;
    let id: number;
    const MAX_STEPS = 200;
    const tick = () => {
      const tNow = tsneStateRef.current;
      const uNow = umapStateRef.current;
      if (tNow.step >= MAX_STEPS && uNow.step >= MAX_STEPS) {
        setRunning(false);
        setDone(true);
        return;
      }
      // t-SNE-flavored: small neighborhood, more attraction
      const tNext: EmbeddingState = neighborEmbedStep(
        { Y: tNow.embedding, neighbors: tsneNeighbors },
        { learningRate: 0.04, repulsion: 1.0, negativeSamples: 5 }
      );
      // UMAP-flavored: larger neighborhood, slightly stronger repulsion
      const uNext: EmbeddingState = neighborEmbedStep(
        { Y: uNow.embedding, neighbors: umapNeighbors },
        { learningRate: 0.06, repulsion: 1.6, negativeSamples: 5 }
      );
      setTsneState({ embedding: tNext.Y, step: tNow.step + 1 });
      setUmapState({ embedding: uNext.Y, step: uNow.step + 1 });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, tsneNeighbors, umapNeighbors]);

  // Drawing.
  const drawPanel = useCallback(
    (key: MethodKey, embedding: number[][]) => {
      const canvas = canvasRefs[key].current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, PANEL_W, PANEL_H);

      // Axes hint
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, PANEL_H / 2);
      ctx.lineTo(PANEL_W, PANEL_H / 2);
      ctx.moveTo(PANEL_W / 2, 0);
      ctx.lineTo(PANEL_W / 2, PANEL_H);
      ctx.stroke();

      // Normalize so each panel fills its box (independently).
      const Y = normalizeEmbedding(embedding);

      const pad = 14;
      for (let i = 0; i < Y.length; i++) {
        const sx = pad + ((Y[i][0] + 1) / 2) * (PANEL_W - 2 * pad);
        const sy = pad + ((1 - Y[i][1]) / 2) * (PANEL_H - 2 * pad);
        ctx.fillStyle = colors[i];
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    [colors, canvasRefs]
  );

  useEffect(() => {
    drawPanel('pca', pcaEmbedding);
  }, [pcaEmbedding, drawPanel]);

  useEffect(() => {
    drawPanel('tsne', tsneState.embedding);
  }, [tsneState.embedding, drawPanel]);

  useEffect(() => {
    drawPanel('umap', umapState.embedding);
  }, [umapState.embedding, drawPanel]);

  const start = () => {
    setRunning(true);
    setDone(false);
  };

  const reset = () => {
    setRunning(false);
    setDone(false);
    setTsneState({ embedding: initEmbedding(features.length, 21 + Math.floor(Math.random() * 1000)), step: 0 });
    setUmapState({ embedding: initEmbedding(features.length, 31 + Math.floor(Math.random() * 1000)), step: 0 });
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        {NUM_CLUSTERS} Gaussian blobs in {DIM} dimensions, {NUM_CLUSTERS * POINTS_PER_CLUSTER} points
        total. Same data, three different 2D embeddings. PCA is a one-shot linear projection;
        t-SNE and UMAP iterate a neighborhood-preserving objective.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {(['pca', 'tsne', 'umap'] as const).map((key) => (
          <div key={key} className="flex flex-col">
            <div className="flex items-baseline justify-between mb-1.5">
              <h4 className="text-sm font-semibold text-teal-300">{METHOD_INFO[key].label}</h4>
              <span className="text-[10px] text-gray-500 font-mono">
                {key === 'pca' ? '1 step' : `step ${(key === 'tsne' ? tsneState : umapState).step}`}
              </span>
            </div>
            <p className="text-[10px] text-gray-500 mb-2">{METHOD_INFO[key].tagline}</p>
            <canvas
              ref={canvasRefs[key]}
              width={PANEL_W}
              height={PANEL_H}
              className="w-full rounded-md border border-gray-800"
            />
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ActionButton
          primary
          tone="teal"
          size="default"
          onClick={() => (running ? setRunning(false) : start())}
        >
          {running ? 'Pause' : done ? 'Resume' : 'Run'}
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
        <span className="text-xs text-gray-400 ml-auto">
          {done && 'Converged. Reset to re-initialize the nonlinear methods.'}
          {!done && !running && 'Press Run to iterate the nonlinear methods.'}
          {running && 'Iterating attract/repel forces on the kNN graph...'}
        </span>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        PCA can only translate, rotate, and scale — so when the cluster centers in 10D do not
        all line up with two coordinate directions, projection collapses them. Neighborhood
        methods like t-SNE and UMAP pull the k-nearest-neighbor graph apart in 2D: same-cluster
        points attract, far-apart points repel. The clusters separate even when no linear
        projection could have done it.
      </p>
    </div>
  );
}
