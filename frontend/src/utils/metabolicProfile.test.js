import { calculateMetabolicProfile, latestMeasurement } from './metabolicProfile';

const today = new Date(2026, 11, 28);
const profile = { sex: 'male', birthDate: '2000-06-15', height: 180,
  nutritionSettings: { activity: 'moderate', goal: 'deficit', adjustment: 200, protein: 20, carbs: 50, fat: 30 } };
const measurements = [{ date: '2026-01-01', weight: 80 }, { date: '2026-12-01', weight: 75 }];

test('usa o peso mais recente e calcula energia e nutrientes', () => {
  const result = calculateMetabolicProfile(profile, measurements, today);
  expect(result.age).toBe(26);
  expect(result.weight).toBe(75);
  expect(result.resting).toBe(1750);
  expect(result.tdee).toBeCloseTo(2712.5);
  expect(result.goal).toBeCloseTo(2512.5);
  expect(result.protein).toBeCloseTo(125.625);
  expect(result.fiber).toBeCloseTo(35.175);
  expect(result.water).toBe(3.7);
});

test('não estima energia sem dados suficientes ou para menores', () => {
  expect(calculateMetabolicProfile({ ...profile, birthDate: '2015-01-01' }, measurements, today).resting).toBeNull();
  expect(calculateMetabolicProfile({ ...profile, sex: '' }, measurements, today).resting).toBeNull();
  expect(calculateMetabolicProfile(profile, [], today).resting).toBeNull();
  expect(latestMeasurement([{ date: '2026-01-01', weight: null }], 'weight')).toBeNull();
});
