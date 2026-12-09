# Knot Theory handoff (remove this folder before opening the PR)

Work in progress moved from the MacBook Pro on 2026-12-09.

- Brief: `knot-brief.md` (build instructions; worktree paths refer to the old machine, so use any checkout of this branch).
- Review brief template: `skolem-review-brief.md` (adapt for Knot Theory: ports, module id, what to check).
- Done and committed earlier: the KnotInfo table through 12 crossings, and the knot engine in `lib/knots/` with tests.
- In this WIP commit: config, registry entry, icon, atlas edges, pronunciations, Topology See also, and the start of `app/knot-theory/` and `components/KnotTheory/`. The builder had just reached "icon, layouts, overview, topology See also" when it was stopped. These files have not been typechecked or tested yet.
- Next: finish the 16 lessons and demos per the brief, run all checks, then an independent review-and-fix pass, then a PR (no test-plan section). After merge, generate audio with `gh workflow run generate-audio.yml --field module=knot-theory --field dry-run=false`.
