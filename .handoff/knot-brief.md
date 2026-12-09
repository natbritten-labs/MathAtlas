# Building the Knot Theory module for MathAtlas

MathAtlas (https://mathatlas.app, open source at natbritten-labs/MathAtlas) is a site of interactive, narrated lessons. Each module covers one topic. Each lesson is built around demos you play with, plus a short audio narration whose script also serves as the transcript. Read CONTRIBUTING.md fully before starting. It covers house style, the narration rules and "Adding a module".

The repository is public under the maintainer's name. Nothing you write may be sloppy, jokey, debug-only, or hold personal details.

The maintainer asked for this one to be **super ambitious and awesome**. It should be the most visually striking module on the site: beautiful 3D knots you can grab, deform and watch relax, with every invariant computed live from whatever knot is on screen.

## Your setup
- Worktree: `/Users/natbritten/repos/mathatlas-knots`, branch `knot-theory` (off public main 0a02c30). Run `npm install` first. Work only here. Never touch `/Users/natbritten/repos/mathatlas`, `/Users/natbritten/repos/instantcube*` or other worktrees.
- Dev server port: **3495**. Chrome remote-debugging port: **9495**.
- Module id and route: `knot-theory`. Title: "Knot Theory". Accent: `cyan` (if the registry tests object, pick another allowed accent and say why). Library: `lib/knots/`. Components: `components/KnotTheory/`. Tests: `__tests__/knots/`.
- Insert the `MATH_MODULES` entry right after `skolem-problem` in `lib/modules.ts`.
- Builds need `NODE_OPTIONS=--max-old-space-size=8192`.
- Commit on the branch as you go, in logical groups, imperative mood, with no co-author lines. Don't push and don't open a PR.

## Existing material: build on it, don't duplicate it
- The older **Topology** module (`app/topology/`, `components/Topology/`, `lib/topology/`) has introductory lessons `knot-basics`, `basic-invariants` and `polynomial-invariants`, with a 3D knot viewer, Reidemeister demo and Jones calculator. Read them. Reuse any sound code (and fix it in your copy if it is wrong), but this module must go much further. Don't edit the Topology module, except to add a ModuleLink to the new module in its overview's See also if one exists.
- The **Poincaré Conjecture** module builds the figure-eight knot complement from ideal tetrahedra and computes its hyperbolic volume. Reuse that library rather than re-deriving it, and link to that lesson.
- **Hopf Fibration** (the Hopf link), **Algebraic Topology** (fundamental groups, covering spaces), **Quantum Field Theory** (Chern–Simons / Witten), **Group Theory** and **Graph Theory** are natural links.

## The ambition bar
Match and exceed the recent flagship modules (about 14 lessons, 40+ demos). Aim for **16 lessons and about 50 demos**. Study Skolem Problem (`app/skolem-problem/`, `lib/skolem/`) and Diophantine Approximation as models of how the recent modules are built: live computation, honest callouts, deep dives, tests.

- **A real knot engine in `lib/knots/`**, thoroughly tested:
  - A knot representation that converts between 3D polylines, planar diagrams (PD codes), Dowker–Thistlethwaite codes and braid words. Project a 3D curve to a diagram and read off crossings and signs.
  - Invariants computed from the diagram on screen: crossing number bounds, writhe, linking number, tricolourability and Fox n-colourings (with the colouring matrix and its determinant), the knot determinant, the Alexander polynomial (via Seifert matrix or Fox calculus), the Conway polynomial, the Kauffman bracket and Jones polynomial (state sum, with a fast enough algorithm for 12+ crossings, e.g. via a planar-diagram tangle contraction), the HOMFLY-PT polynomial if you can do it soundly, signature from a Seifert matrix, the Wirtinger presentation of the knot group, and counting representations of the knot group into a small finite group (S3, S4, A5) as a strong invariant.
  - Seifert's algorithm: Seifert circles, the surface's genus bound, and a 3D rendering of the Seifert surface.
  - A knot-relaxation physics simulation (repulsive energy such as Möbius energy or a simple charged-bead model with a length constraint) so a tangled curve untangles into a clean shape in 3D, and an unknot visibly falls apart into a circle.
  - Reidemeister moves applied to diagrams, and a diagram simplifier.
  - Torus knots T(p,q), pretzel knots, twist knots, connected sums, satellites/cables, Whitehead doubles, and closures of braids, generated parametrically.
  - Optionally: hyperbolic volume via an ideal triangulation of the complement for small knots, if it can be done soundly in the browser; otherwise bundle volumes from KnotInfo and show them, saying so.
- **Real data**: the knot table through at least 10 crossings (ideally 12) from KnotInfo (Livingston and Moore, knotinfo.math.indiana.edu; check its licence and credit it on the page as it asks) or the Knot Atlas (CC BY-SA). Bundle PD codes plus invariants as static TypeScript, with source, retrieval date and licence in a comment. **Write tests that recompute** the Alexander, Jones and determinant values from the PD codes and compare them against the bundled table for every knot. Never fabricate data. Identify a user-drawn knot by looking it up in the table by its invariants.
- **Three.js**: smooth tube geometry with good lighting and materials, OrbitControls, dark background (0x0a0a1a), the build-once pattern with `disposeObject3D`, resize handling, and a WebGL fallback (see what the Geometry module or shared helpers do). Over/under crossings must be legible in 2D diagrams as well (drawn as SVG or canvas with gaps). Performance on a phone matters: keep vertex counts sensible and pause animation off-screen.
- **From history to the frontier**, naming people, papers and dates (verify each before using it): Gauss's linking integral (1833), Kelvin's vortex atoms and Tait's tables (1860s–1880s), Little, Dehn, Alexander (1928), Reidemeister (1927), Seifert (1934), Conway (1960s–70; skein relations), Haken's unknot algorithm, the Perko pair (1974), Jones (1984; Fields Medal 1990), HOMFLY-PT (1985), Kauffman's bracket (1987), Witten's Chern–Simons interpretation (1989), Thurston's hyperbolic knots, Gordon–Luecke (knots are determined by their complements, 1989), Vassiliev invariants, Khovanov homology (1999) and knot Floer homology (Ozsváth–Szabó, Rasmussen), Hoste–Thistlethwaite–Weeks's table of 1,701,936 prime knots up to 16 crossings (1998), Burton's tabulation to 19 crossings (2020), Piccirillo's proof that the Conway knot is not slice (2020, Annals), Lackenby's unknot recognition in quasi-polynomial time (announced 2021), whether the Jones polynomial detects the unknot (open), and Brittenham–Hermiller's 2025 counterexample to additivity of unknotting number. Also DNA knots and topoisomerases, knotted proteins, and knots in physics (knotted vortices in fluids, Kleckner–Irvine 2013). Check for any 2026 developments and include the verified ones. Cite the source and date in the text for anything recent.
- **Deep dives.** Longer theory and proofs go in `<DeepDive>` drawers. The demos lead.
- **About three demos per lesson**, each with a callout that reacts to what the reader has done.

## Lesson plan (16 lessons; adjust titles and demos if you find better ones, but keep the arc)
1. `what-is-a-knot`: grab a 3D knot, deform it, and relax it with the physics simulation; the unknot falls open, the trefoil doesn't. A closed loop in space, up to deformation without cutting.
2. `knot-diagrams`: projecting to a plane, crossings and over/under, rotate the 3D knot and watch the diagram change; codes (DT, PD) as the knot's "spelling".
3. `reidemeister-moves`: the three moves on diagrams, live; Reidemeister's theorem; a hard unknot diagram (e.g. Goeritz's or the "culprit") that needs extra crossings before it simplifies.
4. `the-knot-table`: browse the table to 10–12 crossings in 3D and 2D, Tait's history, the Perko pair duplicate, chirality and invertibility, how many knots per crossing number (with the 16- and 19-crossing counts).
5. `colourings`: tricolourability by hand, then Fox n-colourings; the determinant; which knots each n distinguishes.
6. `linking-number`: two-component links, Gauss's integral computed numerically against the diagram count; Hopf link, Whitehead link (linking number 0 but linked), Borromean rings.
7. `seifert-surfaces`: Seifert's algorithm step by step on any knot, the 3D surface, genus, and the Seifert matrix.
8. `the-alexander-polynomial`: from the Seifert matrix and by skein relation; Conway's version; what it misses (knots with Alexander polynomial 1).
9. `the-jones-polynomial`: Kauffman's state sum animated over states, the Jones polynomial live for any knot, chirality detection, and the open question of whether it detects the unknot.
10. `torus-knots-and-braids`: knots on a torus, T(p,q) live in 3D, braid words and closures, Alexander's and Markov's theorems, braid group relations.
11. `the-knot-group`: the Wirtinger presentation from the diagram, counting representations into S3/S4/A5 to tell knots apart, the link to Algebraic Topology.
12. `unknotting`: unknotting number, crossing changes live, the bounds (signature and others), and Brittenham–Hermiller 2025 non-additivity (verify the exact statement and example).
13. `slice-knots-and-four-dimensions`: knots bounding discs in four-dimensional space, ribbon knots, the slice-ribbon conjecture, Piccirillo's Conway-knot result and the Kinoshita–Terasaka mutant pair.
14. `hyperbolic-knots`: Thurston's trichotomy (torus, satellite, hyperbolic), the figure-eight complement (link the Poincaré lesson), hyperbolic volume as an invariant, and Gordon–Luecke.
15. `knots-in-nature`: DNA and topoisomerases, knotted proteins, knotted vortex rings, molecular knots (synthetic knots in chemistry), with demos grounded in real data where possible.
16. `where-it-stands`: a dated status board (December 2026): unknot recognition complexity (in NP and co-NP; Lackenby's quasi-polynomial claim and its status), whether Jones detects the unknot, the slice-ribbon conjecture, unknotting-number questions, tabulation records, and Khovanov/Floer homology's detection results (Kronheimer–Mrowka: Khovanov homology detects the unknot, 2011). Verify each status before writing it.

Link to related modules where it's natural rather than re-teaching them. The overview needs a "See also:" paragraph, and `ATLAS_EDGES` in `lib/atlas-graph.ts` must match it. **Links to other modules must use `ModuleLink` from `components/shared/ModuleLink.tsx`** (not `<Link className="text-module">`), so they show the target module's accent.

## House style (from CONTRIBUTING, enforced)
- **No required order:** no "prerequisites", "in the next lesson", "as we saw earlier" or "later in this module". Name and link the lesson instead.
- **No quizzes and no playground lessons.** Every demo is the playground.
- **Never hand-type lesson or demo counts.** Use `moduleCountsText(id)` and `demoCount(getModule(id))`.
- **Call topic areas "modules"**, and name them by topic.
- **Hydration:** any number printed with rounding-level digits that could differ between Node and the browser must render client-only. See `components/Riemann/shared/ClientOnly.tsx`.
- **Writing:** plain and direct. Avoid filler like "delve", "tapestry", "it's worth noting", "remarkable" and rhetorical triples.

## Wiring (follow Skolem Problem as it stands on this branch)
- `lib/knot-theory-config.ts`: `KNOT_THEORY_PAGES: LessonInfo[]` plus the navigation functions.
- `components/KnotTheory/KnotTheoryPageLayout.tsx`, `app/knot-theory/layout.tsx` (`moduleLayout('knot-theory')`), the overview at `app/knot-theory/page.tsx`, and lesson pages at `app/knot-theory/<slug>/page.tsx` with their `layout.tsx` metadata files (link previews; see `__tests__/share`).
- The `MATH_MODULES` entry (`id`, `title`, `description`, `longDescription`, `accentColor`, `features`, `pages`), plus an icon in `components/shared/ModuleIcons.tsx` registered in `MODULE_ICONS`.
- Narrations go in `narrations/knot-theory/<slug>.txt`: plain text, 200–400 words, conversational, written to be heard. Name the colours the listener sees. Spell out symbols the way they are spoken ("t to the minus one", "T two three"). Add pronunciations to `PRONUNCIATIONS` in `scripts/generate-audio.mjs` for names such as Reidemeister, Seifert, Alexander (fine), Kauffman, Wirtinger, Kinoshita, Terasaka, Piccirillo, Khovanov, Ozsváth, Szabó, Vassiliev, Thistlethwaite, Goeritz, Lackenby, Kronheimer, Mrowka, Brittenham, Hermiller, Luecke, Perko, Tait, HOMFLY-PT and others (check which already exist). Don't generate audio.
- `__tests__/registry` checks routes, narrations, atlas edges, accents and counts.

## Checks before finishing
- `npm run test:run`, `npm run typecheck`, `npm run lint` (no new warnings in your files), `npm run knip` and `npm run build`. Never build while a dev server is running in the worktree.
- Browser check of every lesson:
  - Headless Chrome with `--headless=new --use-angle=swiftshader --enable-unsafe-swiftshader`.
  - Phone width: start Chrome with `--remote-debugging-port=9495`, call `Emulation.setDeviceMetricsOverride {width: 390, mobile: true}` over CDP (Node's built-in WebSocket is enough), and check that `document.documentElement.scrollWidth <= clientWidth`. `--window-size` below 500 crops instead of resizing. macOS has no `timeout` command.
  - Look at the screenshots yourself: the 3D knots must actually render and look good, crossings must be legible, no NaN, empty charts, overlapping labels or console errors.
- **Robustness:** every slider extreme and button sequence must stay finite, and computations must stay responsive. State sums are exponential: use a polynomial-time-in-practice algorithm or cap the size and say so. The physics simulation must not explode (clamp forces and time steps) and must not let strands pass through each other if the demo claims it preserves the knot type. Add tests for the extremes.

## Report back (concise)
- The lessons, one line each on their demos.
- The datasets: source, licence or citation, and what is recomputed in tests.
- Commits and check results.
- Claims that will date, with their sources, and anything you couldn't verify.
- Anything you couldn't do.
