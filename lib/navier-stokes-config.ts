/**
 * The Navier–Stokes Problem Module Configuration
 *
 * Do smooth solutions of the 3D incompressible Navier–Stokes equations last for ever, or can a
 * smooth flow break down in finite time? Everything is computed live by lib/navier-stokes/: a
 * pseudo-spectral 2D solver the reader stirs, flow past a cylinder by lattice Boltzmann, vortex
 * stretching models, energy budgets, scaling, Burgers' equation, one-dimensional Euler models,
 * shell and dyadic models of the cascade, non-uniqueness mechanisms, and a dated status board.
 */
import type { LessonInfo } from './lesson-navigation';

export const NAVIER_STOKES_PAGES: LessonInfo[] = [
  {
    slug: 'the-problem',
    title: 'The Problem',
    shortTitle: 'The Problem',
    description:
      'Stir a real fluid solver, watch the quantities a singularity would send to infinity, and read the four versions of the Millennium Prize problem that Charles Fefferman wrote down in 2000',
    demoCount: 3,
  },
  {
    slug: 'the-equations',
    title: 'The Equations',
    shortTitle: 'The Equations',
    description:
      'Acceleration, advection, pressure and viscosity, each switched on and off in the solver; the Reynolds number; and vortices shed behind a cylinder at a Strouhal number measured live',
    demoCount: 3,
  },
  {
    slug: 'vorticity',
    title: 'Vorticity and Stretching',
    shortTitle: 'Vorticity',
    description:
      'In two dimensions vorticity is carried along and can never grow; in three it can be stretched. A tube in a strain, Burgers’ vortex, and a velocity-gradient model that blows up only in 3D',
    demoCount: 3,
  },
  {
    slug: 'energy-and-dissipation',
    title: 'Energy and Dissipation',
    shortTitle: 'Energy',
    description:
      'The energy identity checked to many digits, the Taylor–Green vortex decaying exactly on schedule, and why a fixed amount of energy says nothing about how concentrated a flow is',
    demoCount: 3,
  },
  {
    slug: 'scaling-and-criticality',
    title: 'Scaling and Criticality',
    shortTitle: 'Scaling',
    description:
      'The scaling symmetry u ↦ λu(λx, λ²t) checked on the solver, a calculator for which norms are critical, and why energy is supercritical in three dimensions',
    demoCount: 3,
  },
  {
    slug: 'two-dimensions-is-solved',
    title: 'Two Dimensions Is Solved',
    shortTitle: 'Two Dimensions',
    description:
      'Leray and Ladyzhenskaya’s proof that 2D flows stay smooth: enstrophy that can only fall, Ladyzhenskaya’s inequality measured on real functions, and the step that fails in 3D',
    demoCount: 3,
  },
  {
    slug: 'weak-solutions',
    title: 'Weak Solutions',
    shortTitle: 'Weak Solutions',
    description:
      'Leray’s 1934 turbulent solutions as limits of truncated flows, what “weak” means tested against smooth functions, and dissipation that survives as viscosity goes to zero',
    demoCount: 3,
  },
  {
    slug: 'partial-regularity',
    title: 'Partial Regularity',
    shortTitle: 'Partial Regularity',
    description:
      'Caffarelli, Kohn and Nirenberg: singularities, if any, are rarer than a curve. Parabolic dimension measured by box counting, the Beale–Kato–Majda criterion, and the critical scaled dissipation',
    demoCount: 3,
  },
  {
    slug: 'turbulence',
    title: 'Turbulence',
    shortTitle: 'Turbulence',
    description:
      'Kolmogorov’s 1941 theory and the −5/3 law measured in a shell model, the inverse cascade of 2D turbulence in the solver, and the smallest eddies of everyday flows',
    demoCount: 3,
  },
  {
    slug: 'burgers-and-blow-up',
    title: 'Burgers and Blow-Up',
    shortTitle: 'Burgers',
    description:
      'Waves that steepen into shocks at a moment you can compute in advance, viscosity that stops them (checked against the exact Cole–Hopf solution), and the critical dissipation of fractal Burgers',
    demoCount: 3,
  },
  {
    slug: 'euler-singularities',
    title: 'Euler Singularities',
    shortTitle: 'Euler',
    description:
      'Without viscosity: 2D Euler flows whose gradients grow but never blow up, the Constantin–Lax–Majda model that does, and the Hou–Luo model behind the computer-assisted proofs',
    demoCount: 3,
  },
  {
    slug: 'averaged-equations',
    title: 'Averaged Equations',
    shortTitle: 'Averaged',
    description:
      'Tao’s 2014 theorem that an averaged Navier–Stokes equation blows up. A dyadic cascade that empties energy into infinitely many scales in finite time, and why energy bounds cannot tell it apart from the real thing',
    demoCount: 3,
  },
  {
    slug: 'non-uniqueness',
    title: 'Non-Uniqueness',
    shortTitle: 'Non-Uniqueness',
    description:
      'Two weak solutions from one start, the oscillations that convex integration uses to build wild solutions, and solutions that peel away from an unstable state',
    demoCount: 3,
  },
  {
    slug: 'the-state-of-the-problem',
    title: 'The State of the Problem',
    shortTitle: 'Where It Stands',
    description:
      'A dated status board for December 2026: what is proved, what is computed, and the 2026 results on blow-up with and without a force, each against the Clay statement it addresses',
    demoCount: 3,
  },
];
