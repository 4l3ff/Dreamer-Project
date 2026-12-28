import { createMuscleLookup, fillCatalogMuscles, fillSnapshotMuscles, getBuiltinMuscles } from './catalogMuscles';
import { removeLegacyExerciseMedia } from './db';

test('separa músculos principais e secundários de um exercício padrão', () => {
  const original = { id: 'builtin_supino_reto', muscleGroup: 'Peito, tríceps e ombros' };
  const result = fillCatalogMuscles(original, original);
  expect(result.muscleGroup).toBe('Peitoral');
  expect(result.secondaryMuscleGroup).toBe('Tríceps, deltoide anterior');
});

test('preserva grupos secundários preenchidos e exercícios personalizados', () => {
  const exercise = { id: 'exercise_1', muscleGroup: 'Peito', secondaryMuscleGroup: 'Grupo personalizado' };
  expect(fillCatalogMuscles(exercise, exercise)).toBe(exercise);
});

test('recupera grupos e mídia de um exercício de rotina pelo identificador', () => {
  const catalog = [{ id: 'builtin_supino_reto', name: 'Supino reto', muscleGroup: 'Peitoral',
    secondaryMuscleGroup: 'Tríceps', media: '/exercises/exercisesdb/bench-press.mp4', mediaType: 'video/mp4' }];
  const result = fillSnapshotMuscles({ id: 'exercise_1', exerciseId: catalog[0].id, sets: [] }, createMuscleLookup(catalog));
  expect(result.secondaryMuscleGroup).toBe('Tríceps');
  expect(result.media).toBe(catalog[0].media);
  expect(result.sets).toEqual([]);
});

test('remove somente referências aos SVGs de demonstração antigos', () => {
  const result = removeLegacyExerciseMedia({
    media: '/exercises/exercisesdb/diagram-calf-raise.svg',
    image: '/exercises/exercisesdb/diagram-calf-raise.svg',
    poster: '/exercises/exercisesdb/diagram-calf-raise-poster.svg',
    mediaType: 'image/svg+xml',
  });
  expect(result).toMatchObject({ media: null, image: null, poster: null, mediaType: null });
  const custom = { media: '/custom/illustration.svg' };
  expect(removeLegacyExerciseMedia(custom)).toBe(custom);
});

test('possui grupos para as novas variações', () => {
  expect(getBuiltinMuscles('builtin_leg_press_calf')[1]).toBeTruthy();
  expect(getBuiltinMuscles('builtin_triceps_kickback_unilateral')[1]).toBeTruthy();
  expect(getBuiltinMuscles('builtin_band_biceps_curl')[1]).toBeTruthy();
});
