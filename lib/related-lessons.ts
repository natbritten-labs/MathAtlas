import { ATLAS_EDGES } from './atlas-graph';
import { isModuleEnabled } from './feature-flags';
import { MATH_MODULES, moduleRoute, plainTitle, type ModuleId } from './modules';
import { plainText } from './share/plain-text';

// Each group links both ways, including connections that use different vocabulary.
const groups: readonly (readonly `/${ModuleId}/${string}`[])[] = [
  ['/partial-differential-equations/laws-about-neighbours', '/cellular-automata/smooth-worlds'],
  ['/partial-differential-equations/heat', '/fourier/heat-equation'],
  ['/partial-differential-equations/the-smoothing-machine', '/fourier/convolution'],
  ['/partial-differential-equations/waves-on-a-string', '/waves-and-optics/travelling-waves'],
  ['/partial-differential-equations/the-shape-of-a-drum', '/fourier/vibrating-strings-and-drums'],
  ['/partial-differential-equations/ripples-and-dimensions', '/waves-and-optics/waves-in-two-dimensions'],
  ['/partial-differential-equations/laplace-and-equilibrium', '/complex-analysis/harmonic-functions'],
  ['/partial-differential-equations/random-walkers-solve-it', '/thermodynamics/random-motion'],
  ['/partial-differential-equations/point-sources', '/electromagnetism/electric-potential'],
  ['/partial-differential-equations/three-families', '/fluids/potential-flow'],
  ['/partial-differential-equations/separating-variables', '/quantum-mechanics/the-hydrogen-atom'],
  ['/partial-differential-equations/traffic-and-shocks', '/navier-stokes/burgers-and-blow-up', '/cellular-automata/traffic-and-crowds'],
  ['/partial-differential-equations/solitons', '/quantum-mechanics/trapped-particles'],
  ['/partial-differential-equations/patterns-from-nothing', '/cellular-automata/patterns-in-nature'],
  ['/partial-differential-equations/teaching-a-computer', '/diff-equations/numerical'],
  ['/partial-differential-equations/when-solutions-are-not-smooth', '/navier-stokes/weak-solutions'],
  ['/partial-differential-equations/does-a-solution-exist', '/navier-stokes/the-problem'],
  ['/proof-assistants/propositions-as-types', '/logic/proofs-are-programs', '/homotopy-type-theory/rules-of-the-game'],
  ['/proof-assistants/functions-that-prove', '/theory-of-computation/lambda-calculus'],
  ['/proof-assistants/for-all-and-exists', '/logic/quantifier-games'],
  ['/proof-assistants/equality', '/homotopy-type-theory/equality-is-a-space'],
  ['/proof-assistants/induction-is-recursion', '/proof-techniques/mathematical-induction'],
  ['/proof-assistants/tactics', '/logic/natural-deduction'],
  ['/proof-assistants/trying-to-cheat', '/proof-techniques/when-proofs-go-wrong'],
  ['/proof-assistants/machines-that-find-proofs', '/logic/machines-that-prove'],
  ['/proof-assistants/a-million-lines', '/fermats-last-theorem/checked-by-machine', '/four-color-theorem/computer-assisted-proof'],
  ['/proof-assistants/trusting-a-proof', '/logic/incompleteness'],
  ['/cellular-automata/simple-rules', '/fractals/cellular-automata'],
  ['/cellular-automata/the-game-of-life', '/fractals/cellular-automata'],
  ['/cellular-automata/building-a-computer', '/theory-of-computation/tiny-universal-systems'],
  ['/cellular-automata/what-we-can-never-know', '/theory-of-computation/the-halting-problem'],
  ['/cellular-automata/sandpiles', '/thermodynamics/critical-points'],
  ['/cellular-automata/backwards-in-time', '/thermodynamics/the-arrow-of-time'],
  ['/quantum-mechanics/spin', '/quantum/bloch-sphere'],
  ['/relativity/speed-of-light', '/waves-and-optics/interference'],
  ['/relativity/lorentz', '/hyperbolic-geometry/hyperboloid-and-klein'],
  ['/relativity/spacetime-diagrams', '/black-holes/inside-the-horizon'],
  ['/relativity/energy-and-momentum', '/particle-physics/collider-physics'],
  ['/relativity/rotating-frames-and-acceleration', '/classical-mechanics/moving-frames'],
  ['/relativity/curved-spacetime', '/differential-geometry/parallel-transport'],
  ['/relativity/geodesics', '/black-holes/orbits'],
  ['/relativity/gravity-bends-light', '/black-holes/bending-light'],
  ['/relativity/tests-of-relativity', '/black-holes/time-near-a-black-hole'],
  ['/relativity/gravitational-waves', '/black-holes/colliding-black-holes'],
  ['/cosmology/the-expanding-universe', '/relativity/cosmology'],
  ['/cosmology/the-afterglow', '/waves-and-optics/waves-and-quanta'],
  ['/cosmology/sound-waves-in-the-sky', '/waves-and-optics/superposition-and-standing-waves'],
  ['/cosmology/the-first-three-minutes', '/thermodynamics/the-boltzmann-distribution'],
  ['/cosmology/the-cosmic-web', '/fourier/2d-fourier'],
  ['/cosmology/dark-energy', '/statistics/bayesian-statistics'],
  ['/cosmology/is-dark-energy-changing', '/statistics/when-tests-mislead'],
  ['/cosmology/the-hubble-tension', '/relativity/gravitational-waves'],
  ['/cosmology/inflation', '/loop-quantum-gravity/the-big-bounce'],
  ['/cosmology/the-far-future', '/black-holes/hawking-radiation'],
  ['/cosmology/what-we-dont-know', '/particle-physics/particle-zoo'],
  ['/functional-analysis/when-a-point-is-a-function', '/linear-algebra/beyond-arrows'],
  ['/functional-analysis/measuring-size', '/measure-theory/lp-spaces'],
  ['/functional-analysis/filling-the-gaps', '/real-analysis/contractions-and-fixed-points'],
  ['/functional-analysis/casting-shadows', '/linear-algebra/least-squares'],
  ['/functional-analysis/infinite-coordinates', '/fourier/fourier-series'],
  ['/functional-analysis/too-big-to-be-compact', '/real-analysis/compactness-on-the-line'],
  ['/functional-analysis/functionals-and-duals', '/machine-learning/kernels'],
  ['/functional-analysis/slicing-with-planes', '/set-theory/axiom-of-choice'],
  ['/functional-analysis/three-great-theorems', '/fourier/convergence-and-gibbs'],
  ['/functional-analysis/weak-convergence', '/measure-theory/modes-of-convergence'],
  ['/functional-analysis/almost-finite', '/linear-algebra/singular-value-decomposition'],
  ['/functional-analysis/the-spectrum', '/quantum-mechanics/from-atoms-to-solids'],
  ['/functional-analysis/the-spectral-theorem', '/linear-algebra/symmetric-matrices'],
  ['/functional-analysis/when-eigenvalues-mislead', '/fluids/turbulence'],
  ['/functional-analysis/the-language-of-quantum-mechanics', '/quantum-mechanics/position-and-momentum'],
  ['/convexity-and-polytopes/no-dents', '/optimization/convex-sets'],
  ['/convexity-and-polytopes/walking-the-edges', '/optimization/linear-programming'],
  ['/convexity-and-polytopes/through-the-middle', '/optimization/convex-optimization'],
  ['/convexity-and-polytopes/the-five-solids', '/group-theory/symmetry-and-shape'],
  ['/convexity-and-polytopes/cutting-corners', '/symmetry/kaleidoscopes'],
  ['/convexity-and-polytopes/eulers-formula', '/graph-theory/planar'],
  ['/convexity-and-polytopes/the-six-regular-shapes', '/poincare-conjecture/poincares-homology-sphere'],
  ['/convexity-and-polytopes/volume-in-high-dimensions', '/sphere-packing/higher-dimensions'],
  ['/convexity-and-polytopes/adding-shapes', '/frontier-geometry/the-moving-sofa'],
  ['/convexity-and-polytopes/polytopes-from-puzzles', '/combinatorics/catalan-numbers'],
  ['/convexity-and-polytopes/counting-lattice-points', '/geometry/area'],
  ['/chaos/the-double-pendulum', '/classical-mechanics/chaos'],
  ['/chaos/the-shape-of-motion', '/diff-equations/phase-portraits'],
  ['/chaos/tipping-points', '/diff-equations/bifurcations'],
  ['/chaos/how-chaotic-is-it', '/fractals/lorenz'],
  ['/chaos/forecasting-the-weather', '/diff-equations/lorenz'],
  ['/chaos/stretch-and-fold', '/fractals/attractors'],
  ['/chaos/poincares-discovery', '/classical-mechanics/gravity-and-orbits'],
  ['/chaos/order-inside-chaos', '/classical-mechanics/phase-space'],
  ['/chaos/routes-to-chaos', '/fractals/bifurcation'],
  ['/chaos/hidden-in-the-data', '/cycles-and-chaos/chaotic-markets'],
  ['/chaos/what-stays-predictable', '/billiards/chaos-in-the-stadium'],
  ['/number-systems/starting-from-one-rule', '/proof-techniques/mathematical-induction'],
  ['/number-systems/debts-and-directions', '/set-theory/equivalence-relations'],
  ['/number-systems/digits-and-strange-bases', '/fractals/fractal-geometry'],
  ['/number-systems/numbers-in-a-computer', '/how-computers-work/floating-point'],
  ['/number-systems/the-holes-in-the-line', '/real-analysis/what-is-a-real-number'],
  ['/number-systems/algebraic-and-transcendental', '/schanuels-conjecture/algebraic-or-transcendental'],
  ['/number-systems/the-square-root-of-minus-one', '/complex-analysis/basics'],
  ['/number-systems/every-polynomial-has-a-root', '/complex-analysis/counting-zeros'],
  ['/number-systems/numbers-that-turn-space', '/lie-groups/su2-quaternions'],
  ['/number-systems/clock-numbers-and-finite-worlds', '/rings-and-fields/finite-fields'],
  ['/number-systems/another-way-to-be-close', '/p-adic-numbers/what-are-p-adic-numbers'],
  ['/number-systems/surreal-numbers', '/game-theory/games-as-numbers'],
  ['/quantum-mechanics/position-and-momentum', '/fourier/uncertainty-principle'],
  ['/quantum-mechanics/identical-particles', '/thermodynamics/quantum-gases'],
  ['/quantum-mechanics/the-classical-world', '/classical-mechanics/where-it-ends'],
  ['/quantum-mechanics/angular-momentum', '/lie-groups/so3-rotations'],
  ['/electromagnetism/gauss-law', '/vector-calculus/stokes-and-divergence'],
  ['/electromagnetism/em-waves', '/waves-and-optics/polarisation'],
  ['/electromagnetism/magnets-and-materials', '/thermodynamics/the-ising-model'],
  ['/electromagnetism/currents-and-circuits', '/quantum-mechanics/from-atoms-to-solids'],
  ['/electromagnetism/fields-and-relativity', '/relativity/lorentz'],
  ['/quantum-field-theory/the-renormalisation-group', '/thermodynamics/the-ising-model'],
  ['/poincare-conjecture/the-eight-geometries', '/hyperbolic-geometry/hyperbolic-surfaces'],
  ['/poincare-conjecture/ricci-flow', '/geometric-flows/ricci-flow'],
  ['/poincare-conjecture/the-fundamental-group', '/topology/fundamental-group'],
  ['/homotopy-type-theory/the-winding-number', '/topology/winding-numbers', '/complex-analysis/counting-zeros', '/algebraic-topology/covering-spaces'],
  ['/set-theory/orders', '/category-theory/examples'],
  ['/algebraic-geometry/affine-varieties', '/rings-and-fields/polynomial-rings', '/galois-theory/splitting-fields'],
  ['/algebraic-geometry/elliptic-curves', '/birch-swinnerton-dyer/chords-and-tangents'],
  ['/algebraic-geometry/genus-and-riemann-surfaces', '/complex-analysis/many-valued-functions'],
  ['/algebraic-geometry/counting-over-finite-fields', '/rings-and-fields/finite-fields'],
  ['/birch-swinnerton-dyer/local-pieces', '/rings-and-fields/finite-fields'],
  ['/diophantine-approximation/continued-fractions', '/number-theory/continued-fractions'],
  ['/number-theory/gaussian-integers', '/rings-and-fields/unique-factorization'],
  ['/number-theory/pythagorean-triples', '/fermats-last-theorem/curves-and-rational-points'],
  ['/number-theory/testing-and-factoring', '/cryptography/factoring'],
  ['/number-theory/zeta-function', '/riemann-hypothesis/beyond-the-edge'],
  ['/goldbach-conjecture/chens-theorem', '/twin-primes/chens-theorem'],
  ['/goldbach-conjecture/the-parity-barrier', '/twin-primes/the-parity-problem'],
  ['/goldbach-conjecture/the-singular-series', '/twin-primes/the-twin-prime-constant'],
  ['/goldbach-conjecture/the-circle-method', '/fourier/convolution'],
  ['/goldbach-conjecture/why-it-should-be-true', '/riemann-hypothesis/evidence-and-its-limits'],
  ['/logic/sat-solvers', '/computational-complexity/satisfiability'],
  ['/logic/logic-in-practice', '/how-computers-work/adding-with-gates'],
  ['/logic/quantifier-games', '/model-theory/satisfaction-and-truth'],
  ['/logic/soundness-completeness', '/model-theory/the-compactness-theorem'],
  ['/logic/proofs-are-programs', '/theory-of-computation/lambda-calculus', '/homotopy-type-theory/rules-of-the-game'],
  ['/logic/what-cannot-be-decided', '/theory-of-computation/undecidable-puzzles'],
  ['/logic/machines-that-prove', '/proof-techniques/proofs-and-computers'],
  ['/schanuels-conjecture/logarithms-of-algebraic-numbers', '/diophantine-approximation/linear-forms-in-logarithms'],
  ['/schanuels-conjecture/the-conjecture', '/skolem-problem/skolem-meets-schanuel'],
  ['/schanuels-conjecture/deciding-real-exponentials', '/skolem-problem/continuous-and-other-cousins'],
  ['/schanuels-conjecture/algebraic-or-transcendental', '/diophantine-approximation/liouville-numbers'],
  ['/schanuels-conjecture/what-would-follow', '/diophantine-approximation/irrationality-measures'],
  ['/schanuels-conjecture/the-perfect-exponential', '/complex-analysis/counting-zeros'],
  ['/coloring-the-plane/three-is-not-enough', '/frontier-geometry/unit-distances'],
  ['/coloring-the-plane/a-finite-piece-decides', '/graph-theory/coloring'],
  ['/coloring-the-plane/how-a-solver-proves-it', '/computational-complexity/satisfiability'],
  ['/coloring-the-plane/rules-of-the-game', '/set-theory/axiom-of-choice'],
  ['/coloring-the-plane/de-greys-leap', '/four-color-theorem/computer-assisted-proof'],
  ['/fermats-last-theorem/two-worlds-that-match', '/langlands-program/modularity'],
  ['/fermats-last-theorem/the-frey-curve', '/abc-conjecture/szpiro-and-the-frey-curve'],
  ['/fermats-last-theorem/beyond-fermat', '/abc-conjecture/fermat-from-abc'],
  ['/error-correcting-codes/parity-and-hamming', '/information-theory/error-correction'],
  ['/error-correcting-codes/distance', '/sphere-packing/codes-and-spheres'],
  ['/error-correcting-codes/clock-arithmetic-for-bytes', '/rings-and-fields/finite-fields'],
  ['/error-correcting-codes/reed-solomon', '/rings-and-fields/applications'],
  ['/error-correcting-codes/the-shannon-limit', '/information-theory/channel-capacity'],
  ['/error-correcting-codes/checksums', '/cryptography/fingerprints'],
  ['/economic-growth/miracles-and-disasters', '/macroeconomics/business-cycles'],
  ['/economic-growth/compound-growth', '/functions/exponential-growth'],
  ['/game-theory/designing-the-rules', '/auctions-and-market-design/mechanism-design'],
  ['/game-theory/zero-sum-games', '/optimization/linear-programming'],
  ['/game-theory/nash-equilibrium', '/firms-and-markets/oligopoly', '/economic-geography/hotelling'],
  ['/game-theory/focal-points-and-coordination', '/bubbles-and-panics/bank-runs'],
  ['/game-theory/how-machines-learned-poker', '/reinforcement-learning/planning-and-search'],
  ['/game-theory/coalitions-and-fair-shares', '/social-choice/apportionment'],
  ['/integral-calculus/numerical-integration', '/probability/monte-carlo'],
  ['/integral-calculus/taylor-series', '/differential-calculus/approximation', '/complex-analysis/series'],
  ['/real-analysis/foundations', '/set-theory/uncountable-sets'],
  ['/real-analysis/what-is-a-real-number', '/number-theory/continued-fractions'],
  ['/real-analysis/continuity', '/topology/continuity'],
  ['/real-analysis/compactness-on-the-line', '/topology/compactness'],
  ['/real-analysis/monsters', '/fractals/measuring-roughness'],
  ['/real-analysis/integration', '/measure-theory/lebesgue-integration'],
  ['/real-analysis/when-limits-swap', '/measure-theory/convergence-theorems'],
  ['/real-analysis/function-sequences', '/fourier/convergence-and-gibbs'],
  ['/real-analysis/contractions-and-fixed-points', '/topology/fixed-points'],
  ['/complex-analysis/contour', '/vector-calculus/greens-theorem'],
  ['/complex-analysis/mobius-transformations', '/hyperbolic-geometry/mobius-transformations'],
  ['/complex-analysis/applications', '/fluids/potential-flow'],
  ['/complex-analysis/many-valued-functions', '/algebraic-topology/covering-spaces'],
  ['/complex-analysis/analytic-continuation', '/riemann-hypothesis/beyond-the-edge'],
  ['/differential-calculus/optimization', '/optimization/nonlinear-optimization'],
  ['/linear-algebra/markov-and-pagerank', '/probability/markov-chains'],
  ['/linear-algebra/eigenvectors', '/graph-theory/spectral'],
  ['/lie-groups/what-is-a-lie-group', '/group-theory/symmetry-and-shape'],
  ['/group-theory/permutations-and-shuffles', '/simple-groups/alternating-groups'],
  ['/group-theory/cayley-diagrams', '/hyperbolic-geometry/hyperbolic-groups'],
  ['/group-theory/remarkable-tables', '/lie-groups/su2-quaternions'],
  ['/group-theory/subgroups-and-cosets', '/galois-theory/fundamental-theorem'],
  ['/group-theory/conjugacy', '/representation-theory/character-tables'],
  ['/group-theory/products-and-quotients', '/rings-and-fields/quotient-rings'],
  ['/group-theory/homomorphisms', '/rings-and-fields/homomorphisms'],
  ['/group-theory/groups-in-action', '/representation-theory/group-actions'],
  ['/group-theory/groups-from-rules', '/knot-theory/the-knot-group'],
  ['/group-theory/building-blocks', '/simple-groups/what-are-simple-groups', '/galois-theory/solvability'],
  ['/lie-groups/matrix-lie-groups', '/linear-algebra/composition-inverses'],
  ['/fourier/the-dft-and-fft', '/algorithms/fft'],
  ['/fourier/heat-equation', '/geometric-flows/heat-equation'],
  ['/fourier/audio-visualization', '/waves-and-optics/sound'],
  ['/fourier/waves', '/waves-and-optics/travelling-waves', '/functions/waves-and-periodic-functions'],
  ['/fractals/lorenz', '/diff-equations/lorenz'],
  ['/fractals/bifurcation', '/diff-equations/bifurcations'],
  ['/fractals/attractors', '/classical-mechanics/chaos'],
  ['/fractals/fractal-geometry', '/measure-theory/cantor-set'],
  ['/measure-theory/non-measurable-sets', '/set-theory/axiom-of-choice'],
  ['/measure-theory/hausdorff-measure', '/fractals/measuring-roughness'],
  ['/measure-theory/probability-as-measure', '/probability/what-probability-is-made-of'],
  ['/measure-theory/product-measures-and-fubini', '/vector-calculus/multiple-integrals'],
  ['/measure-theory/lp-spaces', '/topology/metric-spaces'],
  ['/measure-theory/mixing-and-recurrence', '/thermodynamics/the-arrow-of-time'],
  ['/fractals/measuring-roughness', '/kakeya-conjecture/measuring-the-unmeasurable'],
  ['/fractals/newtons-method', '/differential-calculus/approximation'],
  ['/fractals/cellular-automata', '/theory-of-computation/tiny-universal-systems'],
  ['/fractals/random-fractals', '/thermodynamics/critical-points'],
  ['/fractals/fractals-in-the-world', '/finance/fat-tails-and-leverage'],
  ['/combinatorics/catalan-numbers', '/data-structures/counting-trees'],
  ['/combinatorics/pigeonhole-and-extremes', '/proof-techniques/pigeonhole-principle'],
  ['/combinatorics/identities', '/proof-techniques/counting-two-ways'],
  ['/combinatorics/tilings', '/aperiodic/tiling-the-plane'],
  ['/combinatorics/young-tableaux-and-growing-shapes', '/representation-theory/young-tableaux', '/random-matrix/tracy-widom'],
  ['/combinatorics/designs-and-finite-planes', '/statistics/designing-experiments'],
  ['/graph-theory/trees', '/algorithms/minimum-spanning-trees', '/data-structures/union-find'],
  ['/graph-theory/paths-cycles', '/algorithms/graph-search', '/data-structures/graphs-as-data'],
  ['/graph-theory/tours', '/algorithms/hard-problems'],
  ['/graph-theory/matchings', '/auctions-and-market-design/stable-matching'],
  ['/graph-theory/flow', '/optimization/linear-programming'],
  ['/graph-theory/graphs-on-surfaces', '/topology/surfaces'],
  ['/graph-theory/expanders-and-random-walks', '/probability/markov-chains', '/linear-algebra/markov-and-pagerank'],
  ['/graph-theory/spreading', '/fractals/random-fractals'],
  ['/information-theory/shannon-entropy', '/algorithms/information-theory'],
  ['/fast-multiplication/three-products-instead-of-four', '/algorithms/recurrences'],
  ['/fast-multiplication/multiplying-through-values', '/algorithms/fft', '/fourier/convolution'],
  ['/fast-multiplication/strassens-seven', '/linear-algebra/composition-inverses'],
  ['/fast-multiplication/fast-in-practice', '/how-computers-work/caches'],
  ['/fast-multiplication/what-it-buys-you', '/graph-theory/paths-cycles'],
  // How Language Models Work
  ['/how-language-models-work/guess-the-next-word', '/machine-learning/language-models', '/information-theory/shannon-entropy'],
  ['/how-language-models-work/paying-attention', '/machine-learning/attention-and-transformers'],
  ['/how-language-models-work/meaning-as-direction', '/machine-learning/embeddings'],
  ['/how-language-models-work/training-from-nothing', '/machine-learning/backpropagation', '/information-theory/kl-divergence'],
  ['/how-language-models-work/from-autocomplete-to-assistant', '/reinforcement-learning/rewards-and-preferences'],
  ['/how-language-models-work/thinking-step-by-step', '/reinforcement-learning/policy-gradients', '/proof-assistants/machines-that-find-proofs'],
  ['/how-language-models-work/tools-and-memory', '/proof-assistants/machines-that-find-proofs'],
  ['/how-language-models-work/making-it-fast', '/how-computers-work/memory'],
];

function words(text: string) {
  return plainText(text).toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ') ?? '';
}

// These headings recur across unrelated topics or need a subject qualifier.
const generic = new Set(['where it stands', 'what is proved', 'what remains', 'fundamental theorem', 'machine age', 'frontier']);

function matches(phrase: string, copy: string) {
  return phrase.includes(' ') && !generic.has(phrase) && copy.includes(` ${phrase} `);
}

const lessons = MATH_MODULES.flatMap(mod => mod.pages.map(page => ({
  id: mod.id,
  href: `${moduleRoute(mod.id)}/${page.slug}`,
  moduleTitle: plainTitle(mod),
  title: page.title,
  description: page.description,
  phrase: words(page.title).replace(/^the /, ''),
  copy: ` ${words(page.title)} ${words(page.description)} `,
})));

const byPath = new Map(lessons.map(lesson => [lesson.href, lesson]));
const links = new Map<string, Set<string>>();
function connect(a: string, b: string) {
  if (!links.has(a)) links.set(a, new Set());
  links.get(a)!.add(b);
}

for (const group of groups) {
  for (const a of group) {
    if (!byPath.has(a)) throw new Error(`Unknown related lesson: ${a}`);
    for (const b of group) if (a !== b) connect(a, b);
  }
}

// Require a complete multi-word lesson title in a neighboring module's copy.
for (const { source, target } of ATLAS_EDGES) {
  const targets = lessons.filter(l => l.id === target);
  for (const a of lessons.filter(l => l.id === source)) {
    for (const b of targets) {
      if (matches(a.phrase, b.copy) || matches(b.phrase, a.copy)) {
        connect(a.href, b.href);
        connect(b.href, a.href);
      }
    }
  }
}

export type RelatedLesson = Pick<(typeof lessons)[number], 'href' | 'moduleTitle' | 'title' | 'description'>;

export function relatedLessons(id: ModuleId, slug: string) {
  const results: RelatedLesson[] = [];
  for (const path of links.get(`${moduleRoute(id)}/${slug}`) ?? []) {
    const { id: target, href, moduleTitle, title, description } = byPath.get(path)!;
    if (target === id || !isModuleEnabled(target)) continue;
    results.push({ href, moduleTitle, title, description });
    if (results.length === 2) break;
  }
  return results;
}
