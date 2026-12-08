import { allocateByLargestRemainder } from './allocate';

describe('allocateByLargestRemainder', () => {
  it('divide igual e o centavo que sobra vai para quem vem antes', () => {
    expect(allocateByLargestRemainder(1000, [1, 1, 1])).toEqual([334, 333, 333]);
  });

  it('segue os pesos e soma o total', () => {
    expect(allocateByLargestRemainder(7, [1, 2])).toEqual([2, 5]);
  });

  it('sem peso, tudo zero', () => {
    expect(allocateByLargestRemainder(100, [0, 0])).toEqual([0, 0]);
  });
});
