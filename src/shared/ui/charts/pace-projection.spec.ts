import { projectPace } from './pace-projection';

const days = [1, 2, 3, 4].map((day) => ({
  day,
  cents: day <= 2 ? day * 1000 : null,
  averageCents: day * 900,
}));

describe('projectPace', () => {
  it('leva o ritmo de até hoje até o último dia', () => {
    expect(projectPace(days, 2)).toBe(4000);
  });

  it('sem hoje no mês, ou no último dia, não há o que prever', () => {
    expect(projectPace(days, null)).toBeNull();
    expect(projectPace(days, 4)).toBeNull();
  });
});
