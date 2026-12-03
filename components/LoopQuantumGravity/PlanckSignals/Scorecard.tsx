'use client';

import React, { useMemo, useState } from 'react';
import { PLANCK_ENERGY_GEV } from '@/lib/loop-quantum-gravity/constants';
import { areaGap } from '@/lib/loop-quantum-gravity/spectra';
import { GAMMA_RAY_BURSTS, energyScaleBound } from '@/lib/loop-quantum-gravity/phenomenology';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type Status = 'established' | 'partial' | 'open' | 'criticised';

interface Item {
  id: string;
  title: string;
  status: Status;
  claim: string;
  detail: string;
  objection: string;
}

const STATUS_META: Record<Status, { label: string; chip: string; dot: string }> = {
  established: {
    label: 'established',
    chip: 'bg-emerald-900/50 text-emerald-300 border-emerald-700',
    dot: 'bg-emerald-400',
  },
  partial: {
    label: 'partial',
    chip: 'bg-sky-900/50 text-sky-300 border-sky-700',
    dot: 'bg-sky-400',
  },
  open: {
    label: 'open',
    chip: 'bg-amber-900/50 text-amber-300 border-amber-700',
    dot: 'bg-amber-400',
  },
  criticised: {
    label: 'criticised',
    chip: 'bg-rose-900/50 text-rose-300 border-rose-700',
    dot: 'bg-rose-400',
  },
};

/** The area gap, in Planck areas, computed rather than quoted. */
const GAP = areaGap();

/** The benchmark linear-order constraint, recomputed from the burst data. */
const BENCHMARK = GAMMA_RAY_BURSTS[0];
const BENCHMARK_BOUND = energyScaleBound(
  BENCHMARK.photonEnergyGeV,
  BENCHMARK.z,
  BENCHMARK.toleranceSeconds,
  1
);
const BENCHMARK_IN_PLANCK = BENCHMARK_BOUND / PLANCK_ENERGY_GEV;

const ITEMS: Item[] = [
  {
    id: 'background-independence',
    title: 'Background independence',
    status: 'established',
    claim: 'No background metric enters the construction at any stage.',
    detail:
      'The theory starts from a bare differentiable manifold, a connection and a densitised triad, and quantises the holonomy-flux algebra without ever choosing a metric to expand around. The Ashtekar-Lewandowski measure exists on the space of generalised connections with no reference to a background, and spatial diffeomorphisms are implemented exactly rather than perturbatively. Nobody disputes that the programme delivers on this.',
    objection:
      'Delivering on it is not evidence that it is the right thing to insist on. A background-independent kinematics does not by itself produce dynamics, a low-energy limit, or a single prediction, and a critic can reasonably say the constraint has been honoured at the cost of everything that would make the theory testable.',
  },
  {
    id: 'uniqueness',
    title: 'The uniqueness theorem for the representation',
    status: 'established',
    claim:
      'The diffeomorphism-invariant representation of the holonomy-flux algebra is essentially unique.',
    detail:
      'Lewandowski, Okolow, Sahlmann and Thiemann in 2006, and independently Fleischhack, proved that there is only one cyclic representation of the holonomy-flux algebra carrying a unitary action of the spatial diffeomorphism group with an invariant vector. Quantum field theory in flat space has nothing like this: there the choice of representation is notoriously non-unique. Here the kinematics is forced.',
    objection:
      'The theorem is a uniqueness statement inside a framework, not a derivation of the framework. It assumes SU(2) holonomies and fluxes as the basic variables and takes spatial diffeomorphism invariance in the specific form the canonical theory uses. It also excludes, by construction, representations in which the flux operators act weakly continuously, which is exactly the property a Fock-like representation would have.',
  },
  {
    id: 'finiteness',
    title: 'A finite kinematical theory',
    status: 'established',
    claim: 'The kinematical Hilbert space is well defined, with no ultraviolet divergences.',
    detail:
      'Smearing the connection along one-dimensional curves and the triad over two-dimensional surfaces produces an algebra whose quantisation needs no regulator that survives to the end. Geometric operators built from these variables are finite, and the divergences that wrecked the perturbative approach do not appear, because there is no short-distance continuum left for them to hide in.',
    objection:
      'Finiteness of the kinematics is cheap if the dynamics is not under control. The hard divergences of quantum gravity, if they exist, would show up in the continuum limit of the dynamics, which is precisely the part that is not established.',
  },
  {
    id: 'area-spectrum',
    title: 'The discrete area spectrum',
    status: 'established',
    claim: `Area is an operator with eigenvalues 8πγℓ_P² Σ √(j(j+1)), and a gap of ${GAP.toFixed(2)} Planck areas.`,
    detail:
      'Rovelli and Smolin computed the spectrum in 1995 and Ashtekar and Lewandowski put the operator on rigorous footing and fixed its normalisation. The discreteness was derived, not assumed: the operator inherits it from the same SU(2) Casimir that quantises angular momentum. The result is the single most quoted achievement of the programme, and within the kinematical theory it is a theorem.',
    objection:
      'The area operator is kinematical, not a Dirac observable: it does not commute with the Hamiltonian constraint, and the surface has to be specified physically rather than by coordinates for the question to be diffeomorphism invariant. Dittrich and Thiemann argued in 2007 that the spectrum of a kinematical operator need not survive into the physical theory; Rovelli and Speziale replied that a partial observable can still carry the discreteness. That argument is unresolved.',
  },
  {
    id: 'volume-spectrum',
    title: 'The volume operator',
    status: 'partial',
    claim: 'Volume is discrete and lives at the nodes, but the operator is not unique.',
    detail:
      'A node needs at least four links meeting at it to carry any volume at all, and the spectrum is discrete. Beyond that the honest summary is that the operator is a messy antisymmetric matrix on the intertwiner space, that the two standard constructions, Rovelli-Smolin and Ashtekar-Lewandowski, are inequivalent and do not agree on the eigenvalues, and that most of what is known about the spectrum at high valence is numerical.',
    objection:
      'There is no established volume gap analogous to the area gap, and the disagreement between the two operators is not a technicality: they differ on which states are volume eigenstates. A quantity that the theory advertises as fundamental is defined only up to a choice.',
  },
  {
    id: 'hamiltonian',
    title: 'The Hamiltonian constraint',
    status: 'open',
    claim: 'An operator exists and is finite, but it is not unique and the dynamics is not fixed.',
    detail:
      'Thiemann constructed a well-defined, ultraviolet-finite Hamiltonian constraint operator in 1996, which was a genuine achievement: the Wheeler-DeWitt operator had resisted definition for thirty years. The constraint algebra closes in a specific, weak sense on diffeomorphism-invariant states.',
    objection:
      'The construction involves choices that no principle fixes: where to attach the new loop, what spin it carries, how to order the operators, which regularisation of the inverse triad to use. Different choices give different theories. The new vertices the operator creates are exceptional, so the resulting dynamics may be too local to propagate a wave of curvature at all, a criticism pressed by Smolin and sharpened by Nicolai, Peeters and Zamaklar in 2005. Nobody has shown that any version has the right classical limit.',
  },
  {
    id: 'semiclassical',
    title: 'The semiclassical and continuum limit',
    status: 'open',
    claim: 'The theory has not been shown to reproduce smooth spacetime. This is the worst problem.',
    detail:
      'There is real progress. Coherent states peaked on classical geometries have been constructed, and the large-spin asymptotics of the vertex amplitude reproduce the Regge action, which is exactly what a discrete approximation to general relativity should give. Barrett and collaborators established this for the EPRL vertex in 2009, extending the Ponzano-Regge asymptotics of 1968.',
    objection:
      'Large-spin asymptotics of a single vertex is not a continuum limit. Taking many vertices and refining the triangulation is uncontrolled, and there are indications the limit misbehaves: the flatness problem, raised by Bonzom and developed by Hellmann and Kaminski, suggests the amplitude may be dominated by flat configurations in the regime that matters. Until a controlled continuum limit exists, the claim that the theory contains general relativity at low energy is a hope with evidence, not a result.',
  },
  {
    id: 'graviton',
    title: 'The graviton propagator',
    status: 'partial',
    claim: 'The two-point function has been computed from spin foams and has the right scaling.',
    detail:
      'Starting in 2006, Rovelli and collaborators computed the graviton two-point function from a spin foam boundary amplitude with a semiclassical boundary state, and recovered the expected inverse-square falloff with distance. This is the closest the covariant formulation has come to touching known low-energy physics.',
    objection:
      'The calculation is at fixed triangulation, to lowest order, and depends on the choice of boundary state. Recovering the full tensorial structure has been harder, and going beyond the leading order would require the same continuum limit that is missing everywhere else. It is an encouraging consistency check rather than a derivation of the graviton.',
  },
  {
    id: 'equivalence',
    title: 'Canonical versus covariant',
    status: 'open',
    claim: 'Nobody has proved that the Hamiltonian theory and the spin foam sum are the same theory.',
    detail:
      'The two formulations agree where they can be compared. The boundary states of a spin foam are spin networks, the same objects the canonical theory builds its Hilbert space from, and the EPRL amplitudes of 2008 were constructed to be compatible with that kinematics. This is genuinely suggestive.',
    objection:
      'Matching boundary data is much weaker than equivalence. No derivation of the spin foam sum from the Hamiltonian constraint exists, and the constraint is itself ambiguous, so it is not clear which canonical theory the spin foams would be equivalent to. The programme currently runs two formulations in parallel and hopes they converge.',
  },
  {
    id: 'matter',
    title: 'Matter coupling and unification',
    status: 'criticised',
    claim: 'Matter can be added, but the theory says nothing about what matter exists.',
    detail:
      'Fermions, gauge fields and scalars can all be coupled, and Thiemann showed the coupled constraints remain finite. Some results suggest matter coupling even improves the ultraviolet behaviour, since matter fields inherit the discreteness of the geometry they live on.',
    objection:
      'Loop quantum gravity is a quantum theory of gravity alone. It does not explain three generations, the gauge group, or a single mass ratio, and it never claimed to. String theory takes the opposite bet, deriving gravity from a consistency requirement on a unified structure. Whether unification is a requirement of a fundamental theory or a hope about one is a matter of taste, but the asymmetry is real and should not be waved away.',
  },
  {
    id: 'immirzi',
    title: 'The Barbero-Immirzi parameter',
    status: 'criticised',
    claim: 'A free parameter with no classical effect that rescales every quantum geometric spectrum.',
    detail:
      'γ enters through a canonical transformation and drops out of the classical vacuum equations of motion, yet it multiplies every area and volume eigenvalue. Its value is fixed by demanding that the horizon state count reproduce the Bekenstein-Hawking entropy, which gives roughly 0.2375 for the SU(2) counting.',
    objection:
      'A parameter that is invisible classically and decisive quantum mechanically is conceptually uncomfortable, and its value depends on which counting scheme and which gauge group one adopts, with the U(1) and SU(2) counts giving different numbers. Fixing it from black hole entropy means that entropy is a calibration, not a prediction. Attempts to remove the problem by analytic continuation to γ = ±i are interesting but not under control.',
  },
  {
    id: 'entropy',
    title: 'Black hole entropy',
    status: 'partial',
    claim: 'An explicit state count gives entropy proportional to horizon area, with a log correction.',
    detail:
      'Ashtekar, Baez, Corichi and Krasnov showed in 1998 that an isolated horizon carries a Chern-Simons theory whose states are labelled by the punctures where spin network links pierce it. Counting them gives entropy proportional to area, with a universal correction of minus three halves the logarithm of the area. The count applies to any isolated horizon, including the ordinary uncharged, non-rotating ones, which is a real advantage.',
    objection:
      'The proportionality is derived; the coefficient one quarter is not, since γ is tuned to produce it. The count also requires a decision about which horizon states are physically distinguishable, and applies to isolated rather than dynamical horizons. String theory computes the coefficient with no free parameter, but only for supersymmetric and near-extremal black holes, so neither side has a complete answer for a black hole in the sky.',
  },
  {
    id: 'singularity',
    title: 'Singularity resolution',
    status: 'partial',
    claim: 'In every model that can be solved, the Big Bang singularity becomes a bounce.',
    detail:
      'Loop quantum cosmology, initiated by Bojowald in 2001 and made precise by Ashtekar, Pawlowski and Singh, adds a single correction to the Friedmann equation, a factor of one minus the density over a critical density of about 0.41 Planck densities. Contraction halts and reverses. In the solvable model the result is a theorem about the quantum evolution, not a numerical accident, and states stay sharply peaked across the bounce.',
    objection:
      'The models are symmetry reduced before quantisation, and quantising a reduced model is not the same as reducing the quantum theory. There is no derivation of loop quantum cosmology from full loop quantum gravity, and the reduced quantisation carries its own ambiguities. Whether the bounce survives in the full theory is unknown.',
  },
  {
    id: 'twisted',
    title: 'Twisted geometries',
    status: 'open',
    claim: 'A generic spin network state does not correspond to a geometry in the ordinary sense.',
    detail:
      'Freidel and Speziale showed in 2010 that the classical phase space of the theory on a fixed graph is a space of twisted geometries: neighbouring polyhedra agree on the area of the face they share but not on its shape, so the polyhedra do not glue into a Regge geometry. This is a precise result and a useful one, since it identifies exactly what the states are.',
    objection:
      'It also means that the picture of space as a neat packing of grains is a special case rather than the general one. Whether the mismatch is washed out in a continuum limit, or whether it signals that generic states have no geometric interpretation at all, is not known.',
  },
  {
    id: 'experiment',
    title: 'Experimental status',
    status: 'open',
    claim: 'No confirmed prediction, no experiment able to decide, and none currently planned.',
    detail: `The Planck energy is about ${(PLANCK_ENERGY_GEV / 1.4e4).toExponential(1)} times the LHC collision energy, so no accelerator will get there. The available handles are indirect: gamma-ray burst timing bounds a phenomenological dispersion relation, and the recomputed benchmark from ${BENCHMARK.name} puts the linear-order scale above ${BENCHMARK_IN_PLANCK.toPrecision(3)} Planck energies. Loop quantum cosmology predicts modifications to the primordial power spectrum at the largest angular scales.`,
    objection:
      'The dispersion bound constrains a hypothesis the theory does not require, so it is not a test of loop quantum gravity. The cosmological signature sits at exactly the angular scales where cosmic variance is largest, so a marginal detection would be unconvincing and a null result excludes little. This is the situation for every approach to quantum gravity, but it is still the situation.',
  },
];

interface ComparisonRow {
  axis: string;
  lqg: string;
  string: string;
}

/**
 * The comparison is on axes where the two programmes actually differ, and it is
 * written so that a proponent of either would recognise their own position.
 */
const COMPARISON: ComparisonRow[] = [
  {
    axis: 'Background independence',
    lqg: 'Built in from the first line. No metric is ever fixed.',
    string:
      'Perturbatively defined on a fixed background. AdS/CFT gives a non-perturbative, background-independent definition, but only for asymptotically anti-de Sitter spacetimes, which ours is not.',
  },
  {
    axis: 'Unification',
    lqg: 'None attempted. Gravity alone; matter is added by hand and unconstrained.',
    string:
      'Gauge fields, matter and gravity in one structure, with gravity forced by consistency. The particular Standard Model is not derived either, and the choice of compactification is enormous.',
  },
  {
    axis: 'Dimensions',
    lqg: 'Three space dimensions and one of time, as observed.',
    string:
      'Ten, or eleven for M-theory. The extra six must be compactified, and the space of consistent compactifications is the landscape.',
  },
  {
    axis: 'Supersymmetry',
    lqg: 'Not required. Can be added but nothing needs it.',
    string:
      'Required for the superstring. No superpartner has been seen, which pushes the breaking scale up but does not exclude the framework.',
  },
  {
    axis: 'Singularity resolution',
    lqg:
      'Big Bang singularity replaced by a bounce in every solvable symmetry-reduced model. Not established in the full theory.',
    string:
      'Several singularities are resolved, including orbifolds and conifolds, and matrix models handle particular cosmologies. Generic spacelike singularities are not resolved.',
  },
  {
    axis: 'Black hole entropy',
    lqg:
      'Counted for any isolated horizon, including ordinary ones, but the coefficient requires tuning the Immirzi parameter.',
    string:
      'Counted exactly, with no free parameter, for supersymmetric and near-extremal black holes. Not for an astrophysical black hole.',
  },
  {
    axis: 'Mathematical control',
    lqg: 'Kinematics rigorous, with a uniqueness theorem. Dynamics ambiguous and the continuum limit missing.',
    string:
      'Perturbative expansion well defined order by order, with powerful dualities. No complete non-perturbative definition in general backgrounds.',
  },
  {
    axis: 'Experimental status',
    lqg: 'No confirmed prediction. No decisive experiment planned.',
    string: 'No confirmed prediction. No decisive experiment planned.',
  },
];

const FILTERS: (Status | 'all')[] = ['all', 'established', 'partial', 'open', 'criticised'];

/**
 * An audit of the programme, item by item.
 *
 * This is the component the lesson exists for. Each row separates three things
 * that get blurred in popular accounts: what has been proved, what has been
 * partly shown and is still being argued about, and what is simply not known.
 * Every entry carries the strongest objection anyone has actually raised
 * against it, because a scorecard that only lists achievements is advertising.
 * The comparison panel does the same job across the two main programmes, on the
 * axes where they genuinely differ, and it declares no winner because there is
 * no evidence with which to declare one.
 */
export function Scorecard({ className = '' }: { className?: string }) {
  const [filter, setFilter] = useState<Status | 'all'>('all');
  const [expanded, setExpanded] = useState<string[]>(['semiclassical']);
  const [showComparison, setShowComparison] = useState(false);

  const counts = useMemo(() => {
    const tally: Record<Status, number> = {
      established: 0,
      partial: 0,
      open: 0,
      criticised: 0,
    };
    for (const item of ITEMS) tally[item.status] += 1;
    return tally;
  }, []);

  const visible = filter === 'all' ? ITEMS : ITEMS.filter((i) => i.status === filter);

  const toggle = (id: string) =>
    setExpanded((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    );

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <ToggleButton pressed={filter === f} onPressedChange={() => setFilter(f)} key={f}>
            <MathText>{f === 'all' ? `all ${ITEMS.length}` : `${STATUS_META[f].label} ${counts[f]}`}</MathText>
          </ToggleButton>
        ))}
        <div className="ml-auto flex gap-2">
          <ActionButton onClick={() => setExpanded(visible.map((i) => i.id))}>
            expand all
          </ActionButton>
          <ActionButton onClick={() => setExpanded([])}>
            collapse
          </ActionButton>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {visible.map((item) => {
          const open = expanded.includes(item.id);
          const meta = STATUS_META[item.status];
          return (
            <div
              key={item.id}
              className="rounded-lg border border-gray-800 bg-gray-800/40 overflow-hidden"
            >
              <button
                onClick={() => toggle(item.id)}
                aria-expanded={open}
                className="w-full text-left px-3 py-2.5 hover:bg-gray-800/70 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${meta.dot}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-gray-100"><MathText>{item.title}</MathText></span>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] rounded border font-mono ${meta.chip}`}
                      >
                        <MathText>{meta.label}</MathText>
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-400 leading-relaxed"><MathText>{item.claim}</MathText></p>
                  </div>
                  <span className="text-gray-500 text-xs shrink-0 mt-1">{open ? '−' : '+'}</span>
                </div>
              </button>
              {open && (
                <div className="px-3 pb-3 pl-8 space-y-2">
                  <p className="text-xs text-gray-300 leading-relaxed"><MathText>{item.detail}</MathText></p>
                  <div className="rounded-md border border-gray-700 bg-gray-900/60 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wide text-rose-300 font-semibold">
                      the strongest objection
                    </div>
                    <p className="mt-1 text-xs text-gray-400 leading-relaxed"><MathText>{item.objection}</MathText></p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4">
        <ToggleButton pressed={showComparison} onPressedChange={() => setShowComparison((s) => !s)}>
          {showComparison ? 'hide the comparison with string theory' : 'compare with string theory'}
        </ToggleButton>

        {showComparison && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="text-left">
                  <th className="py-2 pr-3 text-gray-500 font-medium w-40">axis</th>
                  <th className="py-2 pr-3 text-emerald-300 font-medium">loop quantum gravity</th>
                  <th className="py-2 text-sky-300 font-medium">string theory</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.axis} className="border-t border-gray-800 align-top">
                    <td className="py-2 pr-3 text-gray-300 font-mono text-[11px]"><MathText>{row.axis}</MathText></td>
                    <td className="py-2 pr-3 text-gray-400 leading-relaxed"><MathText>{row.lqg}</MathText></td>
                    <td className="py-2 text-gray-400 leading-relaxed"><MathText>{row.string}</MathText></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[11px] text-gray-500 leading-relaxed">
              The two programmes made different bets. String theory bet on unification and
              accepted a background; loop quantum gravity bet on background independence and gave
              up unification. Each has paid for its bet in a different currency, and the last row
              is identical for both, which is the row that would settle it.
            </p>
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-gray-500 leading-relaxed">
        Read the objections, not just the claims. Four items are settled mathematics, and one of
        them &mdash; the uniqueness theorem &mdash; has no counterpart in ordinary quantum field
        theory. Three of the biggest, the semiclassical limit, the Hamiltonian constraint and the
        equivalence of the two formulations, are open in the strong sense that nobody knows the
        answer rather than the weak sense that nobody has written it up. A reader who finishes
        this list should be able to say precisely which is which.
      </p>
    </div>
  );
}
