'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { stepBox, type Box } from '@/lib/cosmology/nbody';
import { plant, sizeAt, STEPS, type BoxPlan } from '@/lib/cosmology/web';
import { useSimLoop, useTask } from '../shared/kit';

/**
 * Boxes of matter that grow from the first ripples to today. While the reader watches they take one
 * step after another on the page. Otherwise a worker grows them to the wanted moment. `key` names
 * the recipe; a new one grows as far as the old one had.
 */
export function useBox(plans: () => BoxPlan[], key: string, ref: RefObject<Element | null>, pace = 14) {
  const boxes = useRef<Box[]>([]);
  const at = useRef(0);
  const debt = useRef(0);
  const fresh = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [target, setTarget] = useState(STEPS);
  /** Recipe and moment of the boxes on the page, if they were grown here. */
  const [held, setHeld] = useState('');
  const [near, setNear] = useState(false);
  const [shown, setShown] = useState({ step: 0, version: 0 });
  const show = () => setShown((s) => ({ step: at.current, version: s.version + 1 }));
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setNear(true), { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  const want = `${key}|${target}`;
  const away = near && !playing && held !== want;
  const { result, busy } = useTask('grow', { plans: near ? plans() : [], steps: target }, want, away);
  useEffect(() => {
    if (!away || busy || !result) return;
    boxes.current = result;
    at.current = target;
    setHeld(want);
    show();
  }, [away, busy, result, target, want]);
  // A recipe that changes during play starts afresh.
  useEffect(() => {
    fresh.current = true;
  }, [key]);
  useSimLoop((dt) => {
    debt.current = Math.min(2, debt.current + dt * pace);
    if (debt.current < 1) return;
    debt.current--;
    if (fresh.current || !boxes.current.length) {
      boxes.current = plans().map(plant);
      at.current = 0;
      fresh.current = false;
    } else if (at.current >= STEPS) return stop();
    else {
      at.current++;
      for (const b of boxes.current) stepBox(b, sizeAt(at.current));
    }
    show();
  }, playing, ref);
  const stop = () => {
    setTarget(at.current);
    setHeld(`${key}|${at.current}`);
    setPlaying(false);
  };
  return {
    boxes: boxes.current,
    version: shown.version,
    a: sizeAt(shown.step),
    playing,
    ready: shown.version > 0,
    toggle: () => {
      if (playing) return stop();
      fresh.current = at.current >= STEPS || held !== want;
      setPlaying(true);
    },
    replay: () => {
      fresh.current = true;
      setPlaying(true);
    },
    finish: () => {
      setPlaying(false);
      setTarget(STEPS);
    },
  };
}
