import { matchesExercise, normalizeSearch } from './searchText';

test('busca ignora acentos, caixa e espaços', () => {
  expect(normalizeSearch('  TRÍCEPS  ')).toBe('triceps');
  expect(matchesExercise({ name: 'Tríceps testa barra', muscleGroup: 'Tríceps' }, 'triceps barra')).toBe(true);
  expect(matchesExercise({ name: 'Rosca na polia', secondaryMuscleGroup: 'Bíceps' }, 'biceps')).toBe(true);
  expect(matchesExercise({ name: 'Supino reto' }, 'rosca')).toBe(false);
});
