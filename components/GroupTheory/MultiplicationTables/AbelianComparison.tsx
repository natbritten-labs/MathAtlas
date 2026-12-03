'use client';

import { cyclicGroup, symmetricGroup3, buildCayleyTable, toCycleNotation, type Permutation } from '@/lib/galois/groups';
import { elementColorMap, isTableSymmetric } from '@/lib/group-theory/cayley-table';
import { MathText } from '@/components/shared/MathText';

function MiniTable({ elements, title }: { elements: Permutation[]; title: string }) {
  const table = buildCayleyTable(elements);
  const colors = elementColorMap(elements.length);
  const labels = elements.map((e, i) => i === 0 ? 'e' : toCycleNotation(e));
  const symmetric = isTableSymmetric(table);

  return (
    <div className="flex-1">
      <h4 className="text-sm font-semibold text-foreground/80 mb-2 text-center"><MathText>{title}</MathText></h4>
      <div className="overflow-x-auto">
        <table className="border-collapse mx-auto">
          <thead>
            <tr>
              <th className="w-9 h-7 text-[9px] font-mono text-gray-500">*</th>
              {labels.map((l, j) => (
                <th key={j} className="w-9 h-7 text-[9px] font-mono text-center" style={{ color: colors[j] }}><MathText>{l}</MathText></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row, i) => (
              <tr key={i}>
                <td className="w-9 h-7 text-[9px] font-mono text-center font-semibold" style={{ color: colors[i] }}><MathText>{labels[i]}</MathText></td>
                {row.map((val, j) => {
                  const isDiag = i === j;
                  const matchesMirror = table[i][j] === table[j][i];
                  return (
                    <td
                      key={j}
                      className="w-9 h-7 text-[9px] font-mono text-center border border-border"
                      style={{
                        backgroundColor: colors[val] + '25',
                        color: colors[val],
                        outline: !isDiag && !matchesMirror ? '2px solid #ef4444' : 'none',
                      }}
                    >
                      <MathText>{labels[val]}</MathText>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-center text-xs mt-2">
        <span className={`font-semibold ${symmetric ? 'text-module' : 'text-amber-500'}`}>
          {symmetric ? 'Symmetric (abelian)' : 'Not symmetric (non-abelian)'}
        </span>
      </p>
    </div>
  );
}

export function AbelianComparison() {
  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <p className="text-sm text-muted-foreground mb-4">
        An abelian group has a symmetric multiplication table (a · b = b · a for all a, b).
        Compare Z6 (abelian) with S3 (non-abelian). Red outlines show cells where commutativity fails.
      </p>
      <div className="flex flex-col sm:flex-row gap-6">
        <MiniTable elements={cyclicGroup(6)} title="Z6 (Cyclic, Abelian)" />
        <MiniTable elements={symmetricGroup3()} title="S3 (Non-Abelian)" />
      </div>
    </div>
  );
}
