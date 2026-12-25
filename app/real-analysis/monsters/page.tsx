import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { Microscope } from '@/components/RealAnalysis/Monsters/Microscope';
import { BuildAMonster } from '@/components/RealAnalysis/Monsters/BuildAMonster';
import { HideAMonster } from '@/components/RealAnalysis/Monsters/HideAMonster';

export default function MonstersPage() {
  return (
    <RealAnalysisPageLayout slug="monsters">
      <Opening title="Monsters">
        For a long time mathematicians believed that a curve without breaks must have a slope nearly everywhere, with perhaps a few corners. On 18 July 1872 Karl Weierstrass showed the Berlin Academy a continuous curve that has no slope at any point at all.
      </Opening>

      <Part
        title="A Zoom Without an End"
        intro={<>Dive into the curve and don’t expect it to calm down. The zoom goes to 10<sup>150</sup>, computed with exact positions all the way. Compare it with the smooth curve.</>}
        demo={<Microscope />}
        minHeight={1100}
      >
        <Fact name="Karl Weierstrass, 1872, and G. H. Hardy, 1916">If 0 &lt; a &lt; 1 and ab ≥ 1, the sum of a<sup>k</sup> cos(b<sup>k</sup>πx) over k = 0, 1, 2, … is continuous and has no derivative at any x.</Fact>
        <Prose>Weierstrass proved this for odd whole numbers b and a larger product ab. Hardy found the exact condition. Bernard Bolzano had constructed such a curve around 1830, but it lay among his papers and was not published until 1922. In 1903 Teiji Takagi gave the simplest example, made of zigzag lines.</Prose>
      </Part>

      <Part
        title="Breed Your Own"
        intro={<>Each wave is a times as high as the one before and has b times as many swings. Drag the amber point over the map to choose a and b.</>}
        demo={<BuildAMonster />}
        minHeight={950}
      >
        <Proved kind="Theorem" name="for zigzags" statement={<>If b is a whole number and ab ≥ 1, the sum of the zigzags has no derivative at any x.</>}>
          <p>Take b even. Let I<sub>n</sub> be the interval between two neighbouring multiples of 1/(2b<sup>n</sup>) that contains x. The zigzags 0 to n are straight on it, with slopes ±1, ±ab, …, ±(ab)<sup>n</sup>. All later ones are 0 at both its ends. So the chord of the whole curve over I<sub>n</sub> has a slope equal to the sum of those n + 1 numbers.</p>
          <p>If there were a derivative at x, the slopes of these shrinking chords around x would converge to it. But from one n to the next they change by (ab)<sup>n</sup>, which is at least 1. So they don’t converge. For odd b the later zigzags contribute as well, and the changes are still at least a fixed multiple of (ab)<sup>n</sup>.</p>
        </Proved>
      </Part>

      <Part
        title="A Monster in Every Tube"
        intro={<>Draw a curve. However thin the tube around it, there is room inside for a curve without any derivative. Move the lens along and compare.</>}
        demo={<HideAMonster />}
        minHeight={1000}
      >
        <Drawer title="Most continuous functions are monsters">
          <p>Around 1930 Stefan Banach and Stefan Mazurkiewicz proved much more than that monsters are everywhere. Consider all continuous functions on an interval, and call two of them close if their graphs are close all the way along.</p>
          <p>For a number M, take the functions that at some point x are tame in this sense: |f(x + h) − f(x)| ≤ M|h| for all h. Any function can be nudged out of this set by adding a tiny steep zigzag, and after that small changes don’t bring it back. So the set is thin: it has no solid part anywhere. Every function that has a derivative at even one point belongs to such a set for some M = 1, 2, 3, …</p>
          <p>René-Louis Baire had shown in 1899 that a complete space can’t be made up of a sequence of such thin sets. What is left over after removing them all is the bulk of the space, and it consists of monsters. The functions we know from school are the rare exceptions.</p>
        </Drawer>
        <Prose>Charles Hermite wrote in 1893 that he turned away “with fright and horror” from this “lamentable plague” of functions without derivatives. Today such curves are everyday tools: the path of a grain in a glass of water and the price of a share are modelled by curves that have, with probability 1, no derivative anywhere.</Prose>
      </Part>

      <Closing
        points={[
          <>A continuous curve can be without a slope at every single point.</>,
          <>It is built from waves that get lower, so that the sum converges, but not flatter, so that the slopes don’t.</>,
          <>Near every continuous function, as near as you like, there is a monster. In a precise sense, nearly all of them are.</>,
        ]}
      >
        <ModuleLink href="/fractals/measuring-roughness">Measuring Roughness</ModuleLink> for the dimension of such a curve, <LessonLink slug="function-sequences">Sequences of Functions</LessonLink> for why the sum of the waves is continuous, and <ModuleLink href="/fractals/random-fractals">Random Fractals</ModuleLink> for monsters made by chance.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
