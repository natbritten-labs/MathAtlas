import React from 'react';
import type { Metadata } from 'next';
import { LoopQuantumGravityPageLayout } from '@/components/LoopQuantumGravity/LoopQuantumGravityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formalism } from '@/components/LoopQuantumGravity/shared/Formalism';
import { PunctureSurface } from '@/components/LoopQuantumGravity/QuantaOfArea/PunctureSurface';
import { AreaSpectrumLadder } from '@/components/LoopQuantumGravity/QuantaOfArea/AreaSpectrumLadder';
import { WhyYouCannotSeeIt } from '@/components/LoopQuantumGravity/QuantaOfArea/WhyYouCannotSeeIt';
import { BARBERO_IMMIRZI, PLANCK_AREA } from '@/lib/loop-quantum-gravity/constants';
import { areaGap, areaInSquareMetres } from '@/lib/loop-quantum-gravity/spectra';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'The Quanta of Area | Loop Quantum Gravity | MathAtlas',
  description:
    'The area of a surface becomes a self-adjoint operator whose eigenvalues are sums of square roots of j(j+1), with a smallest nonzero value of about 5.17 Planck areas, and a volume operator that lives at the nodes and is far harder.',
};

/** Every number quoted on this page is computed from the module's physics library. */
const GAP = areaGap();
const GAP_SI = areaInSquareMetres(GAP);
const CM2_IN_PLANCK_AREAS = 1e-4 / PLANCK_AREA;
const CM2_IN_PUNCTURES = CM2_IN_PLANCK_AREAS / GAP;

function exponential(x: number, digits = 2): string {
  const exponent = Math.floor(Math.log10(x));
  return `${(x / 10 ** exponent).toFixed(digits)} × 10^${exponent}`;
}

export default function TheQuantaOfAreaPage() {
  return (
    <LoopQuantumGravityPageLayout slug="the-quanta-of-area">
      <PageHeader title="The Quanta of Area" theme="emerald">
        <p>
          Promote the area of a surface to an operator and it comes in steps: a sum over the
          points where spin network links pierce the surface, with nothing between zero and
          about <MathText>{GAP.toFixed(2)}</MathText> Planck areas.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Where a Surface Gets Its Area"
          theme="emerald"
          description={
            <p>
              Add punctures, change their spins, delete them, and watch the total. The surface
              picks up area only where a link pierces it, and each piercing contributes an
              amount fixed by that link&rsquo;s spin.
            </p>
          }
        />
        <PunctureSurface />
        <DeepDive title="From an Integral to a Sum" accentColor="emerald">
          <p>
            The previous lesson built a Hilbert space out of graphs. That was construction work.
            This lesson is where the construction pays: take the classical formula for the area of
            a surface, promote the field in it to an operator on that Hilbert space, and ask what
            the answer can be. The answer is not any positive number. It is a sum of square roots
            of j(j+1), one term for each point where a link of the graph crosses the surface, and
            the smallest nonzero value it can take is about <MathText>{GAP.toFixed(2)}</MathText> Planck areas.
          </p>
          <p>
            Rovelli and Smolin published the calculation in 1995; Ashtekar and Lewandowski put the
            operator on rigorous footing shortly after and fixed its normalisation. It is the
            single most quoted result of the whole programme, and it is worth being precise about
            why. Discrete spectra are not exotic. Angular momentum has one, and the operator here
            is literally built from the same Casimir. What is unusual is that the quantity being
            quantised is a piece of geometry, that nobody put the discreteness in by hand, and
            above all that the spectrum has a gap. Between zero and{' '}
            <MathText>{GAP.toFixed(2)}</MathText> ℓ<sub>P</sub><sup>2</sup> there is nothing. A surface can have no
            area at all, or it can have that much, and there is no state in between.
          </p>
          <p>
            Classically, the area of a surface is an integral over that surface of the
            densitised triad, the variable that took the place of the metric when Ashtekar
            rewrote general relativity in 1986. The triad is a field, so the integral runs over
            a continuum of points, each contributing infinitesimally. Quantising changes the
            character of that expression completely. The triad becomes an operator that is not a
            smooth field at all: acting on a spin network state, it does nothing except where a
            link of the graph is, and there it returns the SU(2) generator carried by that link.
          </p>
          <p>
            The consequence is that the integral collapses. Almost every point of the surface
            contributes exactly zero, because almost every point has no link through it. What
            survives is a finite sum over the punctures, the isolated points where links cross,
            and the square root in the classical formula turns into the square root of the
            Casimir operator of each link&rsquo;s representation. Spin network states are
            therefore not merely convenient; they are the eigenstates of the area operator, and
            their eigenvalues are read off the labels.
          </p>
          <p>
            The smallest label a link can carry is j = 1/2, whose Casimir is √3/2, so the
            smallest nonzero eigenvalue is 4√3 π γ ℓ<sub>P</sub>
            <sup>2</sup>, or <MathText>{GAP.toFixed(3)}</MathText> Planck areas at the standard value γ ={' '}
            {BARBERO_IMMIRZI}. Notice where γ sits. The Barbero-Immirzi parameter drops out of
            the classical equations of motion entirely, but it multiplies every geometric
            eigenvalue, so the quantum theory has a one-parameter family of geometry spectra
            that the classical theory cannot distinguish. Fixing γ from the black hole entropy
            count, as Ashtekar, Baez, Corichi and Krasnov did in 1998, is the standard move, and
            it is a genuine weakness that this is the way the scale gets set.
          </p>
          <Formalism>
            <MathText>{`Classical area of a surface S in the Ashtekar-Barbero variables:

  A[S] = ∫_S d²σ √( n_a n_b E^a_i E^b_i )

     E^a_i = densitised triad, the momentum conjugate to the connection
     n_a   = co-normal to S,  i = 1,2,3 an internal su(2) index

Promote E to an operator on the spin network Hilbert space. Ê^a_i has
support only on the links of the graph; on a link crossing S it acts as
8πγ ℓ_P² times the su(2) generator J_i of that link. The integrand's
square root becomes the square root of the Casimir J·J = j(j+1):

  Â[S] |Γ, {j}, {ι}⟩ = 8πγ ℓ_P² Σ_p √( j_p (j_p + 1) ) · |Γ, {j}, {ι}⟩

     p runs over the punctures: the points where links of Γ cross S
     (links crossing transversally, with no node lying on S)

So the spin network states are eigenstates, and the spectrum is the set of
all sums of Casimir lengths. Smallest nonzero eigenvalue, one j = 1/2 link:

  A_min = 8πγ ℓ_P² · √3/2 = 4√3 π γ ℓ_P²
        = ${GAP.toFixed(4)} ℓ_P² = ${GAP_SI.toExponential(3)} m²   (γ = ${BARBERO_IMMIRZI})

Rovelli-Smolin 1995 for the computation; Ashtekar-Lewandowski for the
rigorous operator and this normalisation.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Whole Spectrum, as a Ladder"
          theme="emerald"
          description={
            <p>
              Every allowed area is drawn as a rung. However you set the sliders, nothing
              appears between zero and the gap, and the rungs crowd together as the area grows.
            </p>
          }
        />
        <AreaSpectrumLadder />
        <DeepDive title="Volume Is Much Harder" accentColor="emerald">
          <p>
            Volume is the same story told badly. The operator exists, it acts at the nodes rather
            than the links, its spectrum is discrete, and a node needs at least four links meeting
            at it to enclose any volume at all. Beyond that the honest summary is that the
            operator is a messy antisymmetric matrix on the intertwiner space, that there are two
            inequivalent well-studied versions of it which do not agree, and that its detailed
            spectrum is a research problem rather than a formula. This page states the area result
            exactly and the volume results only as far as they are actually established.
          </p>
          <p>
            Area is the easy case because the classical expression involves the triad quadratically
            and a surface meets a graph in isolated points. Volume involves a triple product of
            triads, and a region meets a graph in whole segments of link. The regularisation that
            makes sense of the product forces the operator to have support only where three link
            directions can be independent, which is to say at the nodes. Links contribute nothing.
            A node with three links meeting at it contributes nothing either, because the
            antisymmetric triple product of three coplanar-in-the-relevant-sense directions
            vanishes. You need valence four before a node encloses any volume, which is exactly
            the combinatorics of a tetrahedron, the reading that Barbieri made precise in 1998 and
            that the next lesson is built on.
          </p>
          <p>
            What is solidly established: the volume operator is well defined, self-adjoint on the
            kinematical Hilbert space, supported at nodes, zero on nodes of valence three or less,
            and its spectrum is discrete. What is not: almost everything quantitative. There are
            two inequivalent operators in the literature, the Rovelli-Smolin version and the
            Ashtekar-Lewandowski version, differing in how the regularisation treats the
            orientation of the triples of links, and they give different eigenvalues in general.
            The matrix whose eigenvalues you need is antisymmetric on the intertwiner space and
            grows fast with valence, so most of what is known past the smallest cases is
            numerical. Whether the volume spectrum has a gap in the way the area spectrum does is
            not settled either: numerical work by Brunnemann and Rideout found eigenvalues of the
            Ashtekar-Lewandowski operator that approach zero as the spins grow, which would mean
            no uniform smallest nonzero volume.
          </p>
          <p>
            It is worth resisting the temptation to say space comes in grains of a definite size.
            The area result licenses a precise statement and the volume result does not. What both
            support is the weaker and still striking claim that geometry is a spectrum: the
            quantities we call area and volume are observables of a quantum system, they take
            values in a discrete set, and the scale of that set is set by ℓ<sub>P</sub>
            <sup>2</sup> and γ rather than by anything we chose.
          </p>
          <Formalism>
            <MathText>{`Volume of a region R, classically a triple product of triads:

  V[R] = ∫_R d³x √|det E| ,   det E = (1/3!) ε_abc ε^ijk E^a_i E^b_j E^c_k

Regularised on a graph, the operator has support only at the nodes:

  V̂[R] = Σ_{nodes n ⊂ R} V̂_n ,      V̂_n = (8πγ)^{3/2} ℓ_P³ √|q̂_n|

  q̂_n ∝ Σ_{I<J<K} ε(I,J,K) ε_ijk J^i_(I) J^j_(J) J^k_(K)

     I, J, K label the links meeting at n;  J^i_(I) is that link's generator
     the numerical prefactor and the sign factor ε(I,J,K) depend on the
     regularisation — this is exactly where the two versions differ

Consequences that are solid:

  links contribute nothing            volume lives at the nodes
  valence ≤ 3  ⟹  q̂_n = 0            three-valent nodes are volumeless
  valence ≥ 4  ⟹  generally nonzero, and the spectrum is discrete
  scale                               (8πγ)^{3/2} ℓ_P³ ≈ 14.6 ℓ_P³ at γ = ${BARBERO_IMMIRZI}

Two inequivalent operators, both in current use:

  Rovelli-Smolin        sums over triples without the orientation factor
  Ashtekar-Lewandowski  includes it; agrees with the flux quantisation of
                        the classical triad, and is the more standard choice

They do not have the same spectrum. Unlike the area gap, a uniform nonzero
volume gap is not established: Brunnemann and Rideout found numerical
evidence of AL eigenvalues accumulating at zero for high valence.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why Nothing Looks Granular"
          theme="emerald"
          description={
            <p>
              Slide out from the gap towards a proton, a virus and a square centimetre, and
              watch the mean gap between neighbouring eigenvalues collapse exponentially with
              the area.
            </p>
          }
        />
        <WhyYouCannotSeeIt />
        <DeepDive title="Three Objections a Careful Reader Should Have" accentColor="emerald">
          <p>
            <strong className="text-foreground">
              Whose surface, and how do you specify it?
            </strong>{' '}
            The area operator is invariant under the internal SU(2) rotations, so it passes the
            Gauss constraint. Diffeomorphism invariance is more delicate. Asking for the area of
            the surface at fixed coordinates is not a meaningful question in a theory where
            moving the coordinates is gauge; the surface has to be picked out physically, for
            instance as the boundary of a region defined by matter, or as a black hole horizon
            defined by the geometry itself. Only then does the question the operator answers
            correspond to something an observer could set up.
          </p>
          <p>
            <strong className="text-foreground">
              It is a kinematical observable.
            </strong>{' '}
            The area operator does not commute with the Hamiltonian constraint, so it is not a
            Dirac observable of the full theory. It is an operator on the space of states before
            the dynamics has been imposed. Dittrich and Thiemann argued in 2007 that discreteness
            of such kinematical operators does not by itself imply that the corresponding
            physical, fully constrained observables have discrete spectra, and constructed
            examples where the two come apart. Rovelli replied that for the relational
            observables that matter physically the discreteness does survive. The exchange has
            not been settled to everyone&rsquo;s satisfaction, and anyone telling you the
            granularity of space is a theorem is overstating the case.
          </p>
          <p>
            <strong className="text-foreground">
              What about Lorentz contraction?
            </strong>{' '}
            The standard objection is that a smallest area cannot be Lorentz invariant, because a
            boosted observer sees lengths contracted and would report a smaller one. The standard
            reply is that the gap is the smallest eigenvalue of an operator, not a fixed length
            built into a background, and operators are not required to have Lorentz-invariant
            spectra. Angular momentum is the ready example: its spectrum is discrete in every
            frame, the rotation group is unbroken, and no one concludes that space has a preferred
            axis, because a boost or a rotation changes which operator you are measuring rather
            than shifting the spectrum of the one you measured. Rovelli and Speziale made this
            concrete in 2003 for the area operator in particular. It is a real answer, and it is
            not universally accepted; the fully Lorentz-covariant formulation of the theory is
            still an active area rather than a closed one.
          </p>
          <p>
            None of that undoes the demonstration above. Whatever the resolution, the spectrum
            crowds so fast that a surface the size of a proton has gaps between its levels
            smaller than any quantity in physics, and a square centimetre needs at least{' '}
            <MathText>{exponential(CM2_IN_PUNCTURES)}</MathText> punctures of the smallest spin. Granularity at the
            Planck scale and perfectly smooth geometry at every scale we can measure are not in
            tension. That is a feature of the theory, and also the reason it is so hard to test,
            which is the subject of the last lesson in this module.
          </p>
          <Formalism>
            <MathText>{`Numbers, at γ = ${BARBERO_IMMIRZI}:

  ℓ_P   = 1.616255e-35 m           ℓ_P²  = ${PLANCK_AREA.toExponential(3)} m²
  gap   = 4√3πγ ℓ_P² = ${GAP.toFixed(4)} ℓ_P² = ${GAP_SI.toExponential(3)} m²
  1 cm² = 1e-4 m² = ${CM2_IN_PLANCK_AREAS.toExponential(3)} ℓ_P²
        ⟹ at least ${CM2_IN_PUNCTURES.toExponential(3)} punctures of spin 1/2

What the operator is, and is not:

  [Ĝ_i, Â[S]] = 0        gauge invariant under internal SU(2)
  diffeo invariance      only if S is specified physically, e.g. by matter
                         or as an isolated horizon — not by coordinates
  [Ĥ, Â[S]] ≠ 0          so Â is kinematical, not a Dirac observable

The Lorentz objection, and the reply, in one line each:

  objection:  a minimum area picks a frame, since boosts contract lengths
  reply:      spec(Â) is the spectrum of an operator, and boosting changes
              which operator you measure, not the spectrum of the one you
              did. Compare spec(Ĵ_z) = {−j,…,j} in every frame, with the
              rotation group entirely unbroken.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Area is a sum over the punctures where links cross a surface: A = 8πγℓ<sub>P</sub><sup>2</sup> Σ √(j(j+1)).</li>
          <li>The spectrum has a gap: nothing lies between zero and <MathText>{GAP.toFixed(2)}</MathText> Planck areas.</li>
          <li>Volume lives at nodes with at least four links, and is much less well understood.</li>
          <li>The eigenvalues crowd exponentially, so the granularity is invisible at any measurable scale.</li>
        </ul>
      </SummaryCard>
    </LoopQuantumGravityPageLayout>
  );
}
