/**
 * CartPole: balance a pole hinged on a cart that can be pushed left or right.
 *
 * The dynamics are those of Barto, Sutton and Anderson (1983), with the
 * constants and Euler integration used by the OpenAI Gym implementation
 * (CartPole-v1): gravity 9.8 m/s², cart 1.0 kg, pole 0.1 kg, pole half-length
 * 0.5 m, a push of ±10 N, time step τ = 0.02 s. An episode fails when the cart
 * leaves |x| ≤ 2.4 m or the pole leans more than 12° from vertical, and is
 * capped at 500 steps (10 s of simulated time). Reward is +1 per step survived.
 */

import type { Rng } from './random';

export const CARTPOLE = {
  gravity: 9.8,
  massCart: 1.0,
  massPole: 0.1,
  /** Half the pole's length (the distance from hinge to centre of mass). */
  halfLength: 0.5,
  forceMag: 10,
  tau: 0.02,
  xLimit: 2.4,
  thetaLimit: (12 * Math.PI) / 180,
  maxSteps: 500,
} as const;

/** [x, ẋ, θ, θ̇]: cart position (m), velocity (m/s), pole angle from vertical (rad, positive leans right), angular velocity. */
export type CartPoleState = [number, number, number, number];

/** Gym's start distribution: every component uniform on [−0.05, 0.05]. */
export function resetCartPole(rng: Rng): CartPoleState {
  return [0, 0, 0, 0].map(() => (rng() - 0.5) * 0.1) as CartPoleState;
}

/**
 * One Euler step under a horizontal force (newtons, positive pushes right).
 * Action 1 is +forceMag and action 0 is −forceMag (see `actionForce`).
 */
export function cartPoleStep(s: CartPoleState, force: number): CartPoleState {
  const { gravity, massCart, massPole, halfLength, tau } = CARTPOLE;
  const total = massCart + massPole;
  const pml = massPole * halfLength;
  const [x, xDot, theta, thetaDot] = s;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const temp = (force + pml * thetaDot * thetaDot * sin) / total;
  const thetaAcc = (gravity * sin - cos * temp) / (halfLength * (4 / 3 - (massPole * cos * cos) / total));
  const xAcc = temp - (pml * thetaAcc * cos) / total;
  return [x + tau * xDot, xDot + tau * xAcc, theta + tau * thetaDot, thetaDot + tau * thetaAcc];
}

/** Force for a discrete action: 0 pushes left, 1 pushes right. */
export function actionForce(action: number): number {
  return action === 1 ? CARTPOLE.forceMag : -CARTPOLE.forceMag;
}

/** True once the cart has left the track or the pole has fallen past 12°. */
export function cartPoleFailed(s: CartPoleState): boolean {
  return Math.abs(s[0]) > CARTPOLE.xLimit || Math.abs(s[2]) > CARTPOLE.thetaLimit;
}

/**
 * Scale the state to roughly unit size for a network input. The scales are
 * the failure limits for position and angle, and typical speeds for the rest.
 */
const OBS_SCALE: readonly number[] = [2.4, 1.5, CARTPOLE.thetaLimit, 2.0];

export function normaliseObs(s: CartPoleState): number[] {
  return [s[0] / OBS_SCALE[0], s[1] / OBS_SCALE[1], s[2] / OBS_SCALE[2], s[3] / OBS_SCALE[3]];
}

/** Mirror a state left–right (x → −x and θ → −θ, with their velocities). */
export function mirrorState(s: CartPoleState): CartPoleState {
  return [-s[0], -s[1], -s[2], -s[3]];
}
