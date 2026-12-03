'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Worker {
  id: string;
  name: string;
  y: number;
}

interface Job {
  id: string;
  name: string;
  y: number;
}

interface Assignment {
  workerId: string;
  jobId: string;
  active: boolean;
}

interface FlowEdge {
  source: string;
  target: string;
  capacity: number;
  flow: number;
}

const INITIAL_WORKERS: Worker[] = [
  { id: 'w1', name: 'Alice', y: 50 },
  { id: 'w2', name: 'Bob', y: 110 },
  { id: 'w3', name: 'Carol', y: 170 },
  { id: 'w4', name: 'David', y: 230 },
];

const INITIAL_JOBS: Job[] = [
  { id: 'j1', name: 'Design', y: 50 },
  { id: 'j2', name: 'Backend', y: 110 },
  { id: 'j3', name: 'Frontend', y: 170 },
  { id: 'j4', name: 'Testing', y: 230 },
];

const INITIAL_ASSIGNMENTS: Assignment[] = [
  { workerId: 'w1', jobId: 'j1', active: true },
  { workerId: 'w1', jobId: 'j2', active: true },
  { workerId: 'w2', jobId: 'j2', active: true },
  { workerId: 'w2', jobId: 'j3', active: true },
  { workerId: 'w3', jobId: 'j1', active: true },
  { workerId: 'w3', jobId: 'j3', active: true },
  { workerId: 'w3', jobId: 'j4', active: true },
  { workerId: 'w4', jobId: 'j3', active: true },
  { workerId: 'w4', jobId: 'j4', active: true },
];

/**
 * Demo 4: Flow Applications - Bipartite Matching
 * Job assignment problem solved using max flow
 */
export function FlowApplications() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [workers] = useState<Worker[]>(INITIAL_WORKERS);
  const [jobs] = useState<Job[]>(INITIAL_JOBS);
  const [assignments, setAssignments] = useState<Assignment[]>(INITIAL_ASSIGNMENTS);
  const [matchedPairs, setMatchedPairs] = useState<{ worker: string; job: string }[]>([]);
  const [isComputing, setIsComputing] = useState(false);
  const [showFlow, setShowFlow] = useState(false);

  const canvasWidth = 400;
  const canvasHeight = 280;

  const workerX = 100;
  const jobX = 300;
  const sourceX = 30;
  const sinkX = 370;
  const nodeRadius = 20;

  // Build flow network and find max matching
  const findMaxMatching = useCallback(async () => {
    setIsComputing(true);
    setMatchedPairs([]);
    setShowFlow(true);

    await new Promise((r) => setTimeout(r, 300));

    // Build flow network:
    // Source -> Workers (capacity 1)
    // Workers -> Jobs based on assignments (capacity 1)
    // Jobs -> Sink (capacity 1)

    const edges: FlowEdge[] = [];

    // Source to workers
    workers.forEach((w) => {
      edges.push({ source: 's', target: w.id, capacity: 1, flow: 0 });
    });

    // Workers to jobs (based on active assignments)
    assignments
      .filter((a) => a.active)
      .forEach((a) => {
        edges.push({ source: a.workerId, target: a.jobId, capacity: 1, flow: 0 });
      });

    // Jobs to sink
    jobs.forEach((j) => {
      edges.push({ source: j.id, target: 't', capacity: 1, flow: 0 });
    });

    // Ford-Fulkerson
    const allNodes = ['s', ...workers.map((w) => w.id), ...jobs.map((j) => j.id), 't'];

    const findPath = (): string[] | null => {
      // Build residual graph
      const residual = new Map<string, Map<string, number>>();
      allNodes.forEach((n) => residual.set(n, new Map()));

      edges.forEach((e) => {
        const forward = e.capacity - e.flow;
        const backward = e.flow;
        if (forward > 0) residual.get(e.source)!.set(e.target, forward);
        if (backward > 0) residual.get(e.target)!.set(e.source, backward);
      });

      // BFS
      const parent = new Map<string, string>();
      const visited = new Set<string>(['s']);
      const queue = ['s'];

      while (queue.length > 0) {
        const current = queue.shift()!;
        if (current === 't') break;

        const neighbors = residual.get(current);
        if (neighbors) {
          for (const [next, cap] of neighbors) {
            if (!visited.has(next) && cap > 0) {
              visited.add(next);
              parent.set(next, current);
              queue.push(next);
            }
          }
        }
      }

      if (!parent.has('t')) return null;

      // Reconstruct path
      const path: string[] = [];
      let current = 't';
      while (current !== 's') {
        path.unshift(current);
        current = parent.get(current)!;
      }
      path.unshift('s');
      return path;
    };

    // Animate finding paths
    while (true) {
      const path = findPath();
      if (!path) break;

      // Augment flow (bottleneck is always 1 for unit capacity)
      for (let i = 0; i < path.length - 1; i++) {
        const from = path[i];
        const to = path[i + 1];

        const forwardIdx = edges.findIndex((e) => e.source === from && e.target === to);
        if (forwardIdx !== -1) {
          edges[forwardIdx].flow += 1;
        } else {
          const backwardIdx = edges.findIndex((e) => e.source === to && e.target === from);
          if (backwardIdx !== -1) {
            edges[backwardIdx].flow -= 1;
          }
        }
      }

      await new Promise((r) => setTimeout(r, 400));
    }

    // Extract matching from flow
    const matched: { worker: string; job: string }[] = [];
    edges.forEach((e) => {
      if (
        e.flow > 0 &&
        workers.some((w) => w.id === e.source) &&
        jobs.some((j) => j.id === e.target)
      ) {
        const worker = workers.find((w) => w.id === e.source);
        const job = jobs.find((j) => j.id === e.target);
        if (worker && job) {
          matched.push({ worker: worker.name, job: job.name });
        }
      }
    });

    setMatchedPairs(matched);
    setIsComputing(false);
  }, [workers, jobs, assignments]);

  // Toggle assignment
  const toggleAssignment = (workerId: string, jobId: string) => {
    if (isComputing) return;

    const existing = assignments.find(
      (a) => a.workerId === workerId && a.jobId === jobId
    );

    if (existing) {
      setAssignments(
        assignments.map((a) =>
          a.workerId === workerId && a.jobId === jobId
            ? { ...a, active: !a.active }
            : a
        )
      );
    }

    setMatchedPairs([]);
    setShowFlow(false);
  };

  // Reset
  const handleReset = () => {
    setAssignments(INITIAL_ASSIGNMENTS);
    setMatchedPairs([]);
    setShowFlow(false);
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw assignment edges
    assignments.forEach((assignment) => {
      if (!assignment.active) return;

      const worker = workers.find((w) => w.id === assignment.workerId);
      const job = jobs.find((j) => j.id === assignment.jobId);
      if (!worker || !job) return;

      const isMatched = matchedPairs.some(
        (m) => m.worker === worker.name && m.job === job.name
      );

      ctx.beginPath();
      ctx.moveTo(workerX + nodeRadius, worker.y);
      ctx.lineTo(jobX - nodeRadius, job.y);
      ctx.strokeStyle = isMatched ? '#10B981' : '#CBD5E1';
      ctx.lineWidth = isMatched ? 4 : 2;
      ctx.stroke();
    });

    // Draw flow network edges if showing
    if (showFlow) {
      // Source to workers
      workers.forEach((worker) => {
        ctx.beginPath();
        ctx.moveTo(sourceX + 15, worker.y);
        ctx.lineTo(workerX - nodeRadius, worker.y);
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Jobs to sink
      jobs.forEach((job) => {
        ctx.beginPath();
        ctx.moveTo(jobX + nodeRadius, job.y);
        ctx.lineTo(sinkX - 15, job.y);
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Source node
      ctx.beginPath();
      ctx.arc(sourceX, canvasHeight / 2, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#0EA5E9';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', sourceX, canvasHeight / 2);

      // Sink node
      ctx.beginPath();
      ctx.arc(sinkX, canvasHeight / 2, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#8B5CF6';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('T', sinkX, canvasHeight / 2);
    }

    // Draw workers
    workers.forEach((worker) => {
      const isMatched = matchedPairs.some((m) => m.worker === worker.name);

      ctx.beginPath();
      ctx.arc(workerX, worker.y, nodeRadius, 0, Math.PI * 2);
      ctx.fillStyle = isMatched ? '#0EA5E9' : '#F59E0B';
      ctx.fill();
      ctx.strokeStyle = isMatched ? '#0369A1' : '#D97706';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(worker.name.substring(0, 5), workerX, worker.y);
    });

    // Draw jobs
    jobs.forEach((job) => {
      const isMatched = matchedPairs.some((m) => m.job === job.name);

      ctx.beginPath();
      ctx.arc(jobX, job.y, nodeRadius, 0, Math.PI * 2);
      ctx.fillStyle = isMatched ? '#8B5CF6' : '#64748B';
      ctx.fill();
      ctx.strokeStyle = isMatched ? '#6D28D9' : '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 9px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(job.name.substring(0, 7), jobX, job.y);
    });

    // Labels
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Workers', workerX, 270);
    ctx.fillText('Jobs', jobX, 270);
  }, [workers, jobs, assignments, matchedPairs, showFlow]);

  return (
    <div>
      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950 rounded-lg p-3 border-2 border-amber-200 dark:border-amber-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="bg-card rounded w-full"
            aria-label="Bipartite matching visualization"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Green edges = matched pairs in optimal solution
        </p>
      </div>

      {/* Assignment toggles */}
      <div className="mb-6">
        <div className="text-sm font-semibold text-foreground/80 mb-2">
          Toggle Qualifications (click to enable/disable):
        </div>
        <div className="flex flex-wrap gap-2">
          {assignments.map((a) => {
            const worker = workers.find((w) => w.id === a.workerId);
            const job = jobs.find((j) => j.id === a.jobId);
            return (
              <ToggleButton
                pressed={a.active}
                onPressedChange={() => toggleAssignment(a.workerId, a.jobId)}
                tone="amber"
                key={`${a.workerId}-${a.jobId}`}
                disabled={isComputing}
              >
                {worker?.name}→{job?.name}
              </ToggleButton>
            );
          })}
        </div>
      </div>

      {/* Results */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-sky-50 dark:bg-sky-900/30 rounded-lg text-center">
          <div className="text-3xl font-bold text-sky-600 dark:text-sky-400">
            {matchedPairs.length}
          </div>
          <div className="text-sm text-sky-700 dark:text-sky-300 font-semibold">
            Maximum Matching
          </div>
        </div>
        <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-3xl font-bold text-muted-foreground">
            {assignments.filter((a) => a.active).length}
          </div>
          <div className="text-sm text-muted-foreground font-semibold">
            Possible Edges
          </div>
        </div>
      </div>

      {/* Matched pairs */}
      {matchedPairs.length > 0 && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6">
          <div className="font-semibold text-emerald-900 dark:text-emerald-200 mb-2">
            Optimal Assignment
          </div>
          <div className="flex flex-wrap gap-3">
            {matchedPairs.map((m, i) => (
              <div
                key={i}
                className="px-3 py-1 bg-emerald-100 dark:bg-emerald-800 rounded-full text-sm text-emerald-800 dark:text-emerald-200"
              >
                {m.worker} → {m.job}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center mb-6">
        <button
          onClick={findMaxMatching}
          disabled={isComputing}
          className="flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          {isComputing ? 'Computing...' : 'Find Maximum Matching'}
        </button>
        <button
          onClick={handleReset}
          disabled={isComputing}
          className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/80 text-foreground/80 font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>

    </div>
  );
}
