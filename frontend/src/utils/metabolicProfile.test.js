import { calculateMetabolicProfile, latestMeasurement, macroDistribution, nutritionSettingsFor } from './metabolicProfile';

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

test('ajustes leves e moderados usam o gasto total nos dois objetivos', () => {
  const estimate = (goal, intensity) => calculateMetabolicProfile({ ...profile,
    nutritionSettings: { ...profile.nutritionSettings, goal, intensity } }, measurements, today);
  expect(estimate('deficit', 'light').goal).toBeCloseTo(2712.5 * 0.9);
  expect(estimate('surplus', 'moderate').goal).toBeCloseTo(2712.5 * 1.15);
  expect(estimate('deficit', 'moderate').adjustment).toBeCloseTo(-2712.5 * 0.15);
});

test('preserva ajustes antigos e informa quanto falta na distribuição', () => {
  expect(nutritionSettingsFor(profile.nutritionSettings).intensity).toBe('custom');
  expect(macroDistribution({ protein: 20, carbs: 45, fat: 30 })).toEqual({ total: 95, remaining: 5 });
  expect(macroDistribution({ protein: 30, carbs: 50, fat: 30 })).toEqual({ total: 110, remaining: -10 });
});
