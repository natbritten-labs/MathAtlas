import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { BeltDemo } from '@/components/NumberSystems/Turning/BeltDemo';
import { FlyDemo } from '@/components/NumberSystems/Turning/FlyDemo';
import { GimbalDemo } from '@/components/NumberSystems/Turning/GimbalDemo';
import { TwoOrdersDemo } from '@/components/NumberSystems/Turning/TwoOrdersDemo';

export const metadata: Metadata = {
  title: 'Numbers That Turn Space | Number Systems | MathAtlas',
  description:
    'Steer a craft with one number, do two turns in both orders, lose an axis to gimbal lock, and undo a twisted belt.',
};

export default function NumbersThatTurnSpacePage() {
  return (
    <NumberSystemsPageLayout slug="numbers-that-turn-space">
      <Opening title="Numbers That Turn Space">
        Multiplying by i turns a flat page by a quarter turn. Is there a number that turns a spacecraft? It would have to tell pitch from roll, and know that the order of two turns matters. Such numbers exist. They have four parts, and one of them is all it takes to say how a craft is pointing.
      </Opening>

      <DemoSection title="Fly a Number" try="Drag the craft until it fits the violet outline. Then press i, j and k, and watch what they do to it." demo={<FlyDemo />} minHeight={1000}>
        <Prose>
          William Rowan Hamilton had tried for years to multiply numbers with three parts. On 16 October 1843, walking along the Royal Canal in Dublin, he saw that he needed four, and he cut the rule into the stone of Broom Bridge:
        </Prose>
        <Formula>i<sup>2</sup> = j<sup>2</sup> = k<sup>2</sup> = ijk = −1</Formula>
        <Prose>
          Everything else follows. For instance ij = k while ji = −k. He called the new numbers quaternions.
        </Prose>
        <Result
          name="turning with quaternions"
          statement={<>Let u = u<sub>1</sub>i + u<sub>2</sub>j + u<sub>3</sub>k have size 1, and let q = cos(θ/2) + sin(θ/2) u. Then for every v = v<sub>1</sub>i + v<sub>2</sub>j + v<sub>3</sub>k, the product q v q<sup>−1</sup> is v turned by the angle θ about the axis u.</>}
        >
          <p>If v is a multiple of u, it commutes with q, so q v q<sup>−1</sup> = v. The axis stays put.</p>
          <p>If v is at right angles to u, the rule for i, j and k gives uv = −vu, so v q<sup>−1</sup> = q v, because q<sup>−1</sup> = cos(θ/2) − sin(θ/2) u. Hence q v q<sup>−1</sup> = q<sup>2</sup>v = (cos θ + sin θ u) v = cos θ v + sin θ uv. And uv is v turned by a right angle about u. So v is turned by θ. Every v is a sum of these two kinds.</p>
        </Result>
        <Prose>
          Half the angle appears because q works from both sides. It has a strange consequence: q and −q make the same turn.
        </Prose>
      </DemoSection>

      <DemoSection title="Two Turns, Two Orders" try="Press the button and compare where the two crafts end. Then look for two turns whose order does not matter." demo={<TwoOrdersDemo />} minHeight={1050}>
        <Prose>
          Take a book. Tip it forward by a quarter turn and then turn it about the upright axis. Now start again and do it the other way round. It ends up facing another way. Any numbers that describe turns of space must therefore have ab and ba different, and quaternions do. That is no flaw in them. It is what they are for.
        </Prose>
      </DemoSection>

      <DemoSection title="When a Dial Goes Dead" try="Set the pitch to 90° and move the heading and the roll. Then watch the two journeys in the second picture." demo={<GimbalDemo />} minHeight={1250}>
        <Prose>
          You can also give an attitude by three angles, one for each of three nested rings. Pilots do. But when the nose points straight up, two of the rings turn about the same axis, and one direction of turning has gone missing. It is called gimbal lock. No system of three angles escapes it entirely, though the bad spot can be moved.
        </Prose>
        <Prose>
          Three dials also make bad travellers. If each is turned at an even rate, the nose swings about on a detour. Between two unit quaternions there is a shortest arc on a sphere, and following it at an even pace turns the craft about one fixed axis. Ken Shoemake brought the method to computer animation in 1985, and it has turned cameras and characters ever since.
        </Prose>
      </DemoSection>

      <DemoSection title="Turn Twice to Come Back" try="Move the path for a belt with two full turns. Then see whether you can do the same with one." demo={<BeltDemo />} minHeight={1150}>
        <Prose>
          Hold one end of a belt, twist the other end through two full turns, and then try to take the twist out without turning either end. It can be done. With one full turn it cannot.
        </Prose>
        <Prose>
          The unit quaternions show why. As you go along the belt, each link is turned a little further, and its quaternion traces a path. After one full turn the path has reached −1, not 1. After two it is back where it began, and a closed path on a sphere can be drawn together to a point.
        </Prose>
        <Drawer title="Where else this happens">
          <p>An electron behaves like a belt. Turn it through 360° and its state is multiplied by −1; it takes 720° to restore it. The sign was seen in 1975, in experiments that split a beam of neutrons, turned one half and let the halves meet again.</p>
          <p>The unit quaternions make a sphere of three dimensions in space of four. Taking q and −q together gives the space of all turns, so the turns are covered twice. <ModuleLink href="/lie-groups/su2-quaternions">SU(2) and Quaternions</ModuleLink> looks at this from the side of groups, and <ModuleLink href="/hopf-fibration/fibers-and-circles">the Hopf Fibration</ModuleLink> shows what the sphere looks like inside.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>A quaternion of size 1 is a turn of space: its first part is the cosine of half the angle, and the other three point along the axis.</>,
        <>To do p and then q, multiply qp. The order matters because it matters for turns.</>,
        <>q and −q are the same turn. That is why 360° is not quite the same as nothing, and 720° is.</>,
      ]}>
        <Link href="/number-systems/the-last-of-the-family" className={LINK}>The Last of the Family</Link> for numbers with eight parts, <ModuleLink href="/classical-mechanics/spinning-bodies">Spinning Bodies</ModuleLink> for how things tumble, and <ModuleLink href="/group-theory/remarkable-tables">Remarkable Tables</ModuleLink> for the group made by i, j and k.
      </Takeaways>
    </NumberSystemsPageLayout>
  );
}
