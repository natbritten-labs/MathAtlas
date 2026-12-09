# Reviewing and fixing a new MathAtlas module: The Skolem Problem

A builder just finished a 14-lesson module on its own branch. You are an independent reviewer: assume nothing in it is right until you've checked it. The house rules are in CONTRIBUTING.md (read the House style and Narration sections). Each lesson has its demos, `<DeepDive>` text and a narration script at `narrations/<id>/<slug>.txt`, which is both the audio script and the transcript.

## What to check, in priority order
1. **Facts.**
   - Verify claims about people, papers, dates, prizes, events and every quoted number against a primary or reputable source, using web search or fetch. Prioritise the claims the builder flagged as unverified (listed in your task).
   - Fix anything wrong. Soften anything you can't verify, or remove it.
   - Check that bundled data matches its stated source by spot-checking a few values, and that each licence allows redistribution and is credited where required.
2. **Correctness of the maths:**
   - Do the `lib/` functions compute what the page says?
   - Does each narration describe what the demo actually shows, with the right default values, colours and outcomes?
   - Are the models labelled honestly as illustrative where they are?
3. **Demo robustness.**
   - Find, by reading the code and by running the lib, any reachable slider value or button sequence that gives NaN, Infinity, an empty or off-chart plot, a frozen simulation, or a callout that contradicts the stats beside it.
   - Fix it and add a test.
4. **House style:**
   - no reading-order language ("next lesson", "as we saw", "later in this module"); name and link the lesson instead;
   - no quizzes or playground lessons;
   - no hand-typed counts;
   - no course branding.
   - Also flag AI-sounding filler in narrations and text ("delve", "tapestry", "it's worth noting", "in conclusion", rhetorical triples), and rewrite it plainly.
5. **Cosmetics:** overlapping labels and cramped charts at 1100px and 390px.
   - Run a dev server on your port, and headless Chrome with `--headless=new --use-angle=swiftshader --enable-unsafe-swiftshader`.
   - For the phone width, set `Emulation.setDeviceMetricsOverride {width: 390, mobile: true}` over CDP on your Chrome port.
   - Look at the screenshots yourself.
   - Fix the overlaps the builder listed and any you find.

## Rules
- Work only in your worktree and branch, given in your task. Work only in /Users/natbritten/repos/mathatlas-skolem (branch skolem-problem). Never touch /Users/natbritten/repos/mathatlas or any instantcube worktree. Dev server port 3494, Chrome debugging port 9494. Build needs NODE_OPTIONS=--max-old-space-size=8192.
- Commit fixes on the branch in logical groups, imperative mood, no co-author lines. Don't push.
- Don't touch other modules, except to fix a broken link into them.
- Stop the dev server before running `npm run build`.
- Narration scripts aren't recorded, so edit them freely, but keep them between 200 and 400 words.
- Finish with `npm run test:run`, `npm run typecheck`, `npm run lint` (no warnings in module files), `npm run knip` and `npm run build`, all passing.

## Report (concise)
- What you changed, grouped as facts, correctness, robustness, style and cosmetics, with file paths.
- Every fact you checked that was wrong, and its source.
- What you couldn't verify, and how you handled it.
- Remaining concerns, ranked.
- Check results.

## Specific to this module
The module id is `skolem-problem`. The build brief is `skolem-brief.md`, in the same folder as this file. The repository is public under the maintainer's name: also check for anything sloppy, jokey, debug-only or personal.

Check these with particular care:
- **Status framing** (`where-it-stands`, `the-order-five-wall`, `orders-up-to-four`, `skolem-meets-schanuel`):
  - Skolem must read as open from order 5 in the refereed literature; decidable for order ≤ 4 (Mignotte–Shorey–Tijdeman 1984, Vereshchagin 1985). Check exactly what is proved for simple recurrences of order 5 and for positivity (Ouaknine–Worrell 2014 ranges, simple vs non-simple), and that every page agrees.
  - Levent Alpöge's 7 December 2026 claim (Lean file `SkolemProblem`, decidability at every order, proofs `sorry`) must be described as announced and unverified. Check that the transcribed statement and the size of its bound match the Lean file: the archive `statements_only.tar.gz` is on alpo.ge, and `lib/abc/status.ts` records its SHA-256.
- **The builder's unverified list:** Matveev's constant ("roughly 10¹⁰–10¹⁵"), Strassmann 1928, Hosseini–Ouaknine–Worrell (ICALP 2019), Skolem Meets Schanuel (MFCS 2022) authors and claims, Derksen 2007 (characteristic p decidable), Bavencoffe–Bézivin 1995, the 26 July 2026 survey by Bacik, Karimov, Luca, Nieuwveld, Ouaknine, Purser and Worrell, the SODA 2026 coRP result for order ≤ 4, arXiv:2607.15510, Nieuwveld's 2025 thesis, Neary's STACS 2015 mortality result (six 3×3 matrices), Paterson 1970, Kannan–Lipton, Tiwari 2004, Braverman 2006, Tao's 2007 post, Evertse–Schlickewei–Schmidt 2002.
- **The maths:**
  - Record zero counts (6 at order 3 — Berstel; 9 at order 4; 14 at order 5): check the sequences and attributions, and that the "certified complete" p-adic certificates are genuinely sound (Strassmann bounds applied correctly per residue class, correct handling of p and the valuation conditions).
  - The degeneracy test is exact; Skolem–Mahler–Lech statement; Lech's characteristic-p counterexample.
  - Dominant-root thresholds are rigorous bounds, not heuristics, if the page says they are; the order-≤5 classifier's categories match the literature.
  - The order-5 census claim (6 of 52,488 polynomials in [−4, 4] outside every known method): is the classification criterion right, and is the claim worded honestly?
  - The reduction Skolem → Positivity via u² − 1 (check sign/form), Kannan–Lipton orbit problem statement, Tiwari/Braverman loop termination statements, the continuous Skolem lesson, the Markov-chain-as-Skolem example.
- **Performance:** 10⁷-term scans run on load in some lessons. Check that pages stay responsive on load and that nothing heavy starts by default on a phone without chunking.
- The builder also added `layout.tsx` metadata files for the Diophantine Approximation pages because main failed the share test; check that commit is correct and minimal.
