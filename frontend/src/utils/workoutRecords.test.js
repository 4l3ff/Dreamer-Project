import { buildRecordBenchmarks, buildWorkoutRecordIndex, findWorkoutRecords } from './workoutRecords';

const exercise = (weight, reps, completed = true) => ({
  exerciseId: 'leg', name: 'Leg press', sets: [{ weight, reps, completed }],
});
const prior = [{ id: 'a', date: '2026-01-01', exercises: [exercise(150, 5)] }];

test('compara carga, volume e 1RM apenas de séries concluídas', () => {
  const records = findWorkoutRecords([exercise(160, 6), exercise(500, 20, false)], buildRecordBenchmarks(prior));
  expect(records.map(record => record.type)).toEqual(expect.arrayContaining(['load', 'volume', 'estimated1RM', 'workoutVolume']));
  expect(records.find(record => record.type === 'load').value).toBe(160);
  expect(records.find(record => record.type === 'volume').value).toBe(960);
});

test('repetições são comparadas na mesma carga e o primeiro treino cria a base', () => {
  const benchmarks = buildRecordBenchmarks(prior);
  expect(findWorkoutRecords([exercise(100, 10)], benchmarks).some(record => record.type === 'reps')).toBe(false);
  expect(findWorkoutRecords([exercise(150, 6)], benchmarks).some(record => record.type === 'reps')).toBe(true);
  expect(findWorkoutRecords([exercise(150, 5)], buildRecordBenchmarks([]))).toEqual([]);
});

test('histórico compara somente com treinos anteriores', () => {
  const index = buildWorkoutRecordIndex([...prior, { id: 'b', date: '2026-01-02', exercises: [exercise(160, 5)] }]);
  expect(index.get('a')).toEqual([]);
  expect(index.get('b').some(record => record.type === 'load')).toBe(true);
});
