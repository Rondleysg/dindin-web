/**
 * Divide `totalCents` em partes proporcionais a `weights`, pelo maior resto:
 * a soma é sempre o total, e o centavo que sobra vai para quem tem o maior
 * resto (no empate, quem vem antes). Igual à alocação da API.
 */
export function allocateByLargestRemainder(
  totalCents: number,
  weights: readonly number[],
): number[] {
  const sum = weights.reduce((acc, weight) => acc + weight, 0);
  if (sum <= 0) return weights.map(() => 0);
  const exact = weights.map((weight) => (totalCents * weight) / sum);
  const parts = exact.map(Math.floor);
  let left = totalCents - parts.reduce((acc, part) => acc + part, 0);
  const order = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of order) {
    if (left <= 0) break;
    parts[index]! += 1;
    left -= 1;
  }
  return parts;
}
