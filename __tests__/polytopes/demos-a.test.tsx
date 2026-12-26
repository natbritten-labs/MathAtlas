import { CentrePointDemo } from '@/components/ConvexityAndPolytopes/Crowds/CentrePointDemo';
import { HamSandwichDemo } from '@/components/ConvexityAndPolytopes/Crowds/HamSandwichDemo';
import { HellyDemo } from '@/components/ConvexityAndPolytopes/Crowds/HellyDemo';
import { RadonDemo } from '@/components/ConvexityAndPolytopes/Crowds/RadonDemo';
import { CarveDemo } from '@/components/ConvexityAndPolytopes/Duality/CarveDemo';
import { PolarDanceDemo } from '@/components/ConvexityAndPolytopes/Duality/PolarDanceDemo';
import { SliceShadowDemo } from '@/components/ConvexityAndPolytopes/Duality/SliceShadowDemo';
import { MissingAngleDemo } from '@/components/ConvexityAndPolytopes/Euler/MissingAngleDemo';
import { OrderDemo } from '@/components/ConvexityAndPolytopes/Euler/OrderDemo';
import { SweepDemo } from '@/components/ConvexityAndPolytopes/Euler/SweepDemo';
import { InsideDemo } from '@/components/ConvexityAndPolytopes/FiveSolids/InsideDemo';
import { WhyFiveDemo } from '@/components/ConvexityAndPolytopes/FiveSolids/WhyFiveDemo';
import { PullOutDemo } from '@/components/ConvexityAndPolytopes/FourD/PullOutDemo';
import { UnfoldTesseractDemo } from '@/components/ConvexityAndPolytopes/FourD/UnfoldTesseractDemo';
import { VisitorDemo } from '@/components/ConvexityAndPolytopes/FourD/VisitorDemo';
import { LampDemo } from '@/components/ConvexityAndPolytopes/NoDents/LampDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Convexity and Polytopes demos', { CentrePointDemo, HamSandwichDemo, HellyDemo, RadonDemo, CarveDemo, PolarDanceDemo, SliceShadowDemo, MissingAngleDemo, OrderDemo, SweepDemo, InsideDemo, WhyFiveDemo, PullOutDemo, UnfoldTesseractDemo, VisitorDemo, LampDemo });
