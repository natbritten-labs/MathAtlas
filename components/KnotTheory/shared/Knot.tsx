import React from 'react';

/**
 * A knot's table name with a real subscript, e.g. 10<sub>161</sub>. Running text uses this rather
 * than Unicode subscript digits, which the body font lacks. Mirror images take a trailing star.
 */
export function Knot({ name, mirror = false }: { name: string; mirror?: boolean }) {
  const [n, k] = name.split('_');
  if (k === undefined) return <>{name}</>;
  return (
    <span className="whitespace-nowrap">
      {n}
      <sub>{k}</sub>
      {mirror ? '*' : null}
    </span>
  );
}
