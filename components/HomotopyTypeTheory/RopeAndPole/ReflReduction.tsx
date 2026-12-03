'use client';

import React, { useEffect, useState } from 'react';
import { FormalSyntax } from '@/components/HomotopyTypeTheory/shared/FormalSyntax';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const M = 64; // samples per curve

type Pt = { x: number; y: number };
type TabId = 'symmetry' | 'transitivity' | 'transport';

function bezier(p0: Pt, c1: Pt, c2: Pt, p3: Pt): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < M; i++) {
    const t = i / (M - 1);
    const u = 1 - t;
    pts.push({
      x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p3.y,
    });
  }
  return pts;
}

/** First `t` fraction of a polyline, with an interpolated tip point. */
function partial(pts: Pt[], t: number): Pt[] {
  const n = Math.max(0, Math.min(1, t)) * (M - 1);
  const last = Math.floor(n);
  const out = pts.slice(0, last + 1);
  if (last < M - 1) {
    const f = n - last;
    out.push({
      x: pts[last].x + (pts[last + 1].x - pts[last].x) * f,
      y: pts[last].y + (pts[last + 1].y - pts[last].y) * f,
    });
  }
  return out;
}

function toPath(pts: Pt[]): string {
  if (pts.length === 0) return '';
  return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} ` +
    pts.slice(1).map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
}

interface TabDef {
  id: TabId;
  name: string;
  goal: string;
  captions: [string, string, string, string];
  reflCase: string;
  formal: string;
}

const TABS: TabDef[] = [
  {
    id: 'symmetry',
    name: 'Symmetry',
    goal: 'Goal: every path p : x = y has an inverse p⁻¹ : y = x.',
    captions: [
      'A generic path p : x = y. The endpoint y is free — nothing pins it down.',
      'Path induction: slide the free endpoint back along the path, all the way to refl.',
      'Now only one case remains, and it is easy: refl⁻¹ :≡ refl.',
      'Un-slide. The refl case propagates back out: p⁻¹ : y = x exists for every path p.',
    ],
    reflCase: 'refl_x ⁻¹  :≡  refl_x',
    formal: `inversion, defined by path induction:
  family     C(x, y, p) :≡ (y = x)
  refl case  c(x) :≡ refl_x         — a path x = x, as required
  hence      _⁻¹ : Π(x y : A) (x = y) → (y = x)
  computes:  refl⁻¹ ≡ refl`,
  },
  {
    id: 'transitivity',
    name: 'Transitivity',
    goal: 'Goal: paths compose — from p : x = y and q : y = z, build p · q : x = z.',
    captions: [
      'Two generic paths, p : x = y and q : y = z, meeting at the free point y.',
      'Induct on p: its endpoint y slides home, dragging the start of q along with it.',
      'On refl the composite is forced: refl · q :≡ q.',
      'Un-slide, and composition p · q : x = z exists for every pair of paths.',
    ],
    reflCase: 'refl_x · q  :≡  q',
    formal: `composition, defined by path induction on p:
  family     C(x, y, p) :≡ Π(z : A) (y = z) → (x = z)
  refl case  c(x) :≡ λz. λq. q
  hence      _·_ : (x = y) → (y = z) → (x = z)
  computes:  refl · q ≡ q`,
  },
  {
    id: 'transport',
    name: 'Transport',
    goal: 'Goal: a path p : x = y moves data — it induces transport : B(x) → B(y) for any family B.',
    captions: [
      'A family B hangs a fiber over each point. The element b lives in B(x); the path p runs to y.',
      'Induct on p: the free endpoint slides home, and the two fibers merge into one.',
      'Over refl there is nowhere to go: transport(refl) :≡ the identity function on B(x).',
      'Un-slide, and every path now carries b across: transport(p, b) : B(y).',
    ],
    reflCase: 'transport^B(refl_x)  :≡  id_{B(x)}',
    formal: `transport, defined by path induction:
  given a family  B : A → 𝒰
  family     C(x, y, p) :≡ B(x) → B(y)
  refl case  c(x) :≡ id_{B(x)}
  hence      transport^B : (x = y) → B(x) → B(y)
  computes:  transport^B(refl) ≡ id`,
  },
];

// Fixed geometry per tab
const SYM = {
  x: { x: 140, y: 160 } as Pt,
  p: bezier({ x: 140, y: 160 }, { x: 220, y: 30 }, { x: 330, y: 230 }, { x: 430, y: 110 }),
};
const TRA = {
  x: { x: 110, y: 175 } as Pt,
  y0: { x: 295, y: 80 } as Pt,
  z: { x: 475, y: 170 } as Pt,
  p: bezier({ x: 110, y: 175 }, { x: 160, y: 80 }, { x: 230, y: 60 }, { x: 295, y: 80 }),
  q: bezier({ x: 295, y: 80 }, { x: 370, y: 105 }, { x: 430, y: 220 }, { x: 475, y: 170 }),
  comp: bezier({ x: 110, y: 175 }, { x: 230, y: 238 }, { x: 390, y: 242 }, { x: 475, y: 170 }),
};
const TPT = {
  x: { x: 160, y: 205 } as Pt,
  p: bezier({ x: 160, y: 205 }, { x: 240, y: 178 }, { x: 320, y: 178 }, { x: 400, y: 205 }),
};

const PHASE_NAMES = ['generic path', 'reel in', 'the refl case', 'generalize'];

/**
 * "Prove it on refl, get it everywhere." Three constructions — symmetry,
 * transitivity, transport — each defined by the same two-step move: slide
 * the free endpoint back so the path becomes refl, state the refl case,
 * then watch the general answer un-slide back out over every path.
 */
export function ReflReduction({ className = '' }: { className?: string }) {
  const [tabId, setTabId] = useState<TabId>('symmetry');
  const [phase, setPhase] = useState(0);
  const [t, setT] = useState(1);

  const tab = TABS.find((tb) => tb.id === tabId) ?? TABS[0];

  // Animate t toward the target the current phase demands
  useEffect(() => {
    const target = phase === 1 || phase === 2 ? 0 : 1;
    let raf = 0;
    const tick = () => {
      let settled = false;
      setT((cur) => {
        const d = target - cur;
        if (Math.abs(d) < 0.006) {
          settled = true;
          return target;
        }
        return cur + d * 0.055;
      });
      if (!settled) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, tabId]);

  const selectTab = (id: TabId) => {
    setTabId(id);
    setPhase(0);
    setT(1);
  };

  const atRefl = t < 0.12;

  const renderSymmetry = () => {
    const pPts = partial(SYM.p, t);
    const tip = pPts[pPts.length - 1];
    const inv = phase >= 3 ? [...pPts].reverse().map((p) => ({ x: p.x, y: p.y + 16 })) : [];
    return (
      <g>
        <ellipse cx={285} cy={130} rx={252} ry={106} fill="#10102a" stroke="#2b2b4d" strokeWidth={1.5} />
        <path d={toPath(pPts)} fill="none" stroke="#a78bfa" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        {phase >= 3 && inv.length > 1 && (
          <g opacity={t}>
            <path d={toPath(inv)} fill="none" stroke="#34d399" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" markerEnd="url(#refl-arrow)" />
            <text x={290} y={225} fill="#34d399" fontSize={13} fontFamily="monospace" textAnchor="middle">p⁻¹ : y = x</text>
          </g>
        )}
        {!atRefl && (
          <text x={265} y={58} fill="#a78bfa" fontSize={13} fontFamily="monospace" opacity={Math.min(1, t * 2)}>p</text>
        )}
        <circle cx={SYM.x.x} cy={SYM.x.y} r={5.5} fill="#c4b5fd" />
        <text x={SYM.x.x - 6} y={SYM.x.y + 22} fill="#c4b5fd" fontSize={13} fontFamily="monospace">x</text>
        {atRefl ? (
          <g>
            <circle cx={SYM.x.x} cy={SYM.x.y} r={11} fill="none" stroke="#a78bfa" strokeWidth={2} />
            <text x={SYM.x.x + 18} y={SYM.x.y - 12} fill="#a78bfa" fontSize={13} fontFamily="monospace">refl</text>
          </g>
        ) : (
          <g>
            <circle cx={tip.x} cy={tip.y} r={5.5} fill="#fb7185" />
            <text x={tip.x + 10} y={tip.y - 8} fill="#fb7185" fontSize={13} fontFamily="monospace">y</text>
          </g>
        )}
      </g>
    );
  };

  const renderTransitivity = () => {
    const pPts = partial(TRA.p, t);
    const tip = pPts[pPts.length - 1];
    const dx = tip.x - TRA.y0.x;
    const dy = tip.y - TRA.y0.y;
    const qPts = TRA.q.map((p, i) => {
      const s = 1 - i / (M - 1);
      return { x: p.x + dx * s, y: p.y + dy * s };
    });
    return (
      <g>
        <ellipse cx={290} cy={140} rx={252} ry={106} fill="#10102a" stroke="#2b2b4d" strokeWidth={1.5} />
        {phase >= 3 && (
          <g opacity={t}>
            <path d={toPath(TRA.comp)} fill="none" stroke="#34d399" strokeWidth={2.5} strokeDasharray="6 5" strokeLinecap="round" markerEnd="url(#refl-arrow)" />
            <text x={295} y={238} fill="#34d399" fontSize={13} fontFamily="monospace" textAnchor="middle">p · q : x = z</text>
          </g>
        )}
        <path d={toPath(pPts)} fill="none" stroke="#a78bfa" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <path d={toPath(qPts)} fill="none" stroke="#22d3ee" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        {!atRefl && (
          <text x={180} y={92} fill="#a78bfa" fontSize={13} fontFamily="monospace" opacity={Math.min(1, t * 2)}>p</text>
        )}
        <text x={415} y={125} fill="#22d3ee" fontSize={13} fontFamily="monospace">q</text>
        <circle cx={TRA.x.x} cy={TRA.x.y} r={5.5} fill="#c4b5fd" />
        <text x={TRA.x.x - 6} y={TRA.x.y + 22} fill="#c4b5fd" fontSize={13} fontFamily="monospace">x</text>
        <circle cx={TRA.z.x} cy={TRA.z.y} r={5.5} fill="#c4b5fd" />
        <text x={TRA.z.x + 10} y={TRA.z.y + 6} fill="#c4b5fd" fontSize={13} fontFamily="monospace">z</text>
        {atRefl ? (
          <g>
            <circle cx={TRA.x.x} cy={TRA.x.y} r={11} fill="none" stroke="#a78bfa" strokeWidth={2} />
            <text x={TRA.x.x - 30} y={TRA.x.y - 16} fill="#a78bfa" fontSize={13} fontFamily="monospace">refl</text>
          </g>
        ) : (
          <g>
            <circle cx={tip.x} cy={tip.y} r={5.5} fill="#fb7185" />
            <text x={tip.x - 4} y={tip.y - 12} fill="#fb7185" fontSize={13} fontFamily="monospace">y</text>
          </g>
        )}
      </g>
    );
  };

  const renderTransport = () => {
    const pPts = partial(TPT.p, t);
    const tip = pPts[pPts.length - 1];
    const bx = TPT.x.x;
    const by = 95;
    return (
      <g>
        <ellipse cx={290} cy={205} rx={244} ry={34} fill="#10102a" stroke="#2b2b4d" strokeWidth={1.5} />
        <text x={505} y={210} fill="#55557a" fontSize={13} fontFamily="monospace">A</text>
        {/* fibers */}
        <ellipse cx={tip.x} cy={118} rx={30} ry={62} fill="none" stroke="#22d3ee" strokeWidth={1.5} opacity={0.9} />
        <ellipse cx={bx} cy={118} rx={30} ry={62} fill="none" stroke="#a78bfa" strokeWidth={1.5} />
        <text x={bx - 52} y={70} fill="#a78bfa" fontSize={12} fontFamily="monospace">B(x)</text>
        {!atRefl && (
          <text x={tip.x + 34} y={70} fill="#22d3ee" fontSize={12} fontFamily="monospace">B(y)</text>
        )}
        {/* the path p in the base */}
        <path d={toPath(pPts)} fill="none" stroke="#a78bfa" strokeWidth={3} strokeLinecap="round" />
        {!atRefl && (
          <text x={272} y={175} fill="#a78bfa" fontSize={13} fontFamily="monospace" opacity={Math.min(1, t * 2)}>p</text>
        )}
        {/* transported element */}
        {phase >= 3 && (
          <g opacity={t}>
            <path
              d={`M ${bx} ${by} Q ${(bx + tip.x) / 2} 42 ${tip.x} ${by}`}
              fill="none"
              stroke="#34d399"
              strokeWidth={2}
              strokeDasharray="5 5"
              markerEnd="url(#refl-arrow)"
            />
            <circle cx={tip.x} cy={by} r={5} fill="#34d399" />
            <text x={tip.x + 12} y={by + 4} fill="#34d399" fontSize={12} fontFamily="monospace">transport(p, b)</text>
          </g>
        )}
        <circle cx={bx} cy={by} r={5} fill="#c4b5fd" />
        <text x={bx - 22} y={by + 4} fill="#c4b5fd" fontSize={13} fontFamily="monospace">b</text>
        {/* base points */}
        <circle cx={TPT.x.x} cy={TPT.x.y} r={5} fill="#c4b5fd" />
        <text x={TPT.x.x - 5} y={TPT.x.y + 22} fill="#c4b5fd" fontSize={13} fontFamily="monospace">x</text>
        {atRefl ? (
          <g>
            <circle cx={TPT.x.x} cy={TPT.x.y} r={10} fill="none" stroke="#a78bfa" strokeWidth={2} />
            <text x={TPT.x.x + 16} y={TPT.x.y + 24} fill="#a78bfa" fontSize={13} fontFamily="monospace">refl</text>
          </g>
        ) : (
          <g>
            <circle cx={tip.x} cy={tip.y} r={5} fill="#fb7185" />
            <text x={tip.x - 4} y={tip.y + 22} fill="#fb7185" fontSize={13} fontFamily="monospace">y</text>
          </g>
        )}
      </g>
    );
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {TABS.map((tb) => (
          <ToggleButton
            pressed={tabId === tb.id}
            onPressedChange={() => selectTab(tb.id)}
            size="default"
            key={tb.id}
          >
            <MathText>{tb.name}</MathText>
          </ToggleButton>
        ))}
      </div>

      <p className="text-sm text-foreground/80 font-medium"><MathText>{tab.goal}</MathText></p>

      <svg
        viewBox="0 0 560 260"
        role="img"
        aria-label={`${tab.name}: ${tab.captions[phase]}`}
        className="w-full max-w-[560px] mx-auto rounded-lg border border-border bg-[#0a0a1a]"
      >
        <defs>
          <marker
            id="refl-arrow"
            viewBox="0 0 10 10"
            refX={8}
            refY={5}
            markerWidth={7}
            markerHeight={7}
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#34d399" />
          </marker>
        </defs>
        {tabId === 'symmetry' && renderSymmetry()}
        {tabId === 'transitivity' && renderTransitivity()}
        {tabId === 'transport' && renderTransport()}
      </svg>

      <div className="flex flex-wrap gap-2 items-center">
        <ActionButton
          primary
          size="default"
          onClick={() => setPhase((p) => Math.min(p + 1, 3))}
          disabled={phase >= 3}
        >
          Step
        </ActionButton>
        <ActionButton
          onClick={() => {
            setPhase(0);
            setT(1);
          }}
          size="default"
          disabled={phase === 0}
        >
          Reset
        </ActionButton>
        <span className="text-xs text-muted-foreground font-mono">
          step {phase} / 3 — <MathText>{PHASE_NAMES[phase]}</MathText>
        </span>
      </div>

      <p aria-live="polite" className="text-sm text-muted-foreground min-h-[2.5rem]">
        <MathText>{tab.captions[phase]}</MathText>
      </p>

      {phase >= 2 && (
        <div className="rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 font-mono text-sm text-emerald-800 dark:text-emerald-300">
          <MathText>{tab.reflCase}</MathText>
        </div>
      )}

      <FormalSyntax><MathText>{tab.formal}</MathText></FormalSyntax>
    </div>
  );
}
