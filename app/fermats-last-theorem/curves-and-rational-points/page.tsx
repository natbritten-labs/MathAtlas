import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { LineSweep } from '@/components/Fermat/RationalPoints/LineSweep';
import { FermatCurves } from '@/components/Fermat/RationalPoints/FermatCurves';
import { GenusAndPoints } from '@/components/Fermat/RationalPoints/GenusAndPoints';

export const metadata: Metadata = {
  title: 'Curves and Rational Points | Fermat’s Last Theorem | MathAtlas',
  description: 'Fermat’s equation as a curve. Sweep a line round the circle, watch rational points vanish at n = 3, and see what genus and Faltings’s theorem say about how many there can be.',
};

export default function CurvesPage() {
  return (
    <FermatPageLayout slug="curves-and-rational-points">
      <PageHeader title="Curves and Rational Points" theme="emerald">
        <p>
          Divide xⁿ + yⁿ = zⁿ by zⁿ. A solution in whole numbers becomes a point on the curve Xⁿ + Yⁿ = 1 with both coordinates fractions. So Fermat’s question is about geometry: which curves pass through rational points, and
          how many?
        </p>
      </PageHeader>

      <Part
        title="Sweeping the Circle"
        intro="Fix the point (−1, 0) and tilt a line through it. Whenever the slope is a fraction, the line meets the circle again at a point with fractions for coordinates."
        demo={<LineSweep />}
        minHeight={820}
      >
        <TheoremProof
          accent="emerald"
          kind="Proposition"
          statement={<>The rational points of x² + y² = 1 other than (−1, 0) are exactly the points ((t² − s²)/(t² + s²), 2st/(t² + s²)) with s and t whole numbers, t ≠ 0.</>}
        >
          <p>
            Put y = m(x + 1) into x² + y² = 1 and divide by x + 1. What is left is 1 − x = m²(1 + x), so x = (1 − m²)/(1 + m²) and y = 2m/(1 + m²). With m = s/t these are the fractions above. Conversely, a rational point has a rational slope m = y/(x + 1).
          </p>
        </TheoremProof>
      </Part>

      <Part
        title="Now Change the Exponent"
        intro="Rational points are marked in amber. At n = 2 they crowd the curve. Raise n and look again, with denominators as large as you like."
        demo={<FermatCurves />}
        minHeight={780}
      >
        <Prose>
          The curves for larger n bulge towards the corner of the square, and they thread their way between all the fractions. A search cannot establish that. It can only fail to find a point.
        </Prose>
      </Part>

      <Part
        title="Genus Decides"
        intro="Compare six curves. What matters most is the genus, the number of holes in the surface that the curve becomes when complex numbers are allowed."
        demo={<GenusAndPoints />}
        minHeight={900}
      >
        <Theorem accent="emerald" name="Faltings, 1983; conjectured by Mordell, 1922">
          A smooth curve of genus 2 or more, defined by equations with rational coefficients, has only finitely many rational points.
        </Theorem>
        <Formula>genus of xⁿ + yⁿ = 1 &nbsp;=&nbsp; (n − 1)(n − 2)/2</Formula>
        <DeepDive title="Why finite was not enough" accentColor="emerald">
          <p>
            The genus is 3 for n = 4 and grows from there, so for each exponent n ≥ 4 there are at most finitely many solutions without a common factor. It was the first result to say anything about every exponent at once, and Gerd Faltings
            received a Fields Medal for the work in 1986.
          </p>
          <p>
            But finite can mean 0 or 10,000. Faltings’s proof shows that the list ends and gives no bound on how large the numbers in it may be, so no computer search can be declared complete on the strength of it. For the curve x⁴ + y⁴ = 17 the
            list was settled only in 2001, by methods made for the purpose. For Fermat’s equation one would need such a method for each exponent, and something new was required to treat them all together. The{' '}
            <ModuleLink href="/abc-conjecture/fermat-from-abc">abc conjecture</ModuleLink> would supply bounds of the right kind for large exponents.
          </p>
        </DeepDive>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Solutions of xⁿ + yⁿ = zⁿ are rational points on the curve xⁿ + yⁿ = 1.</li>
          <li>On the circle, lines of rational slope find every rational point, and there are infinitely many.</li>
          <li>For genus 1, tangents make new points from old, and there may be finitely or infinitely many.</li>
          <li>For genus 2 and above there are only finitely many. That covers every exponent from 4 up.</li>
          <li>Finitely many is not the same as none, so Faltings’s theorem does not prove Fermat’s.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/birch-swinnerton-dyer/chords-and-tangents">Birch and Swinnerton-Dyer: Chords and Tangents</ModuleLink> for the group law on curves of genus 1, and{' '}
          <Link href="/fermats-last-theorem/one-exponent-is-enough" className={LINK}>
            One Exponent Is Enough
          </Link>{' '}
          for what Faltings’s theorem gives for almost all exponents.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
