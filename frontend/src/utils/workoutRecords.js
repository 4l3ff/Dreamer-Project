import { normalizeSearch } from './searchText';

export const RECORD_LABELS = {
  load: 'Maior carga',
  volume: 'Maior volume',
  estimated1RM: '1RM estimado',
  reps: 'Repetições na carga',
  workoutVolume: 'Volume do treino',
};

export const exerciseRecordKey = exercise => String(exercise.exerciseId || normalizeSearch(exercise.name));
const round = value => Math.round(value * 10) / 10;

const summarize = exercises => {
  const entries = new Map();
  let totalVolume = 0;
  (exercises || []).forEach(exercise => {
    const key = exerciseRecordKey(exercise);
    if (!key) return;
    const entry = entries.get(key) || { name: exercise.name, load: 0, volume: 0, estimated1RM: 0, reps: new Map() };
    (exercise.sets || []).filter(set => set.completed !== false).forEach(set => {
      const weight = Number(set.weight) || 0;
      const reps = Number(set.reps) || 0;
      if (weight < 0 || reps <= 0 || !Number.isFinite(weight) || !Number.isFinite(reps)) return;
      entry.load = Math.max(entry.load, weight);
      entry.volume += weight * reps;
      totalVolume += weight * reps;
      if (weight > 0 && reps <= 10) {
        const estimated = reps === 1 ? weight : weight * (1 + reps / 30);
        entry.estimated1RM = Math.max(entry.estimated1RM, estimated);
      }
      const loadKey = String(weight);
      entry.reps.set(loadKey, Math.max(entry.reps.get(loadKey) || 0, reps));
    });
    entries.set(key, entry);
  });
  return { entries, totalVolume };
};

const addWorkoutToBenchmarks = (benchmarks, workout) => {
    const summary = summarize(workout.exercises);
    benchmarks.workoutVolume = Math.max(benchmarks.workoutVolume, summary.totalVolume);
    summary.entries.forEach((entry, key) => {
      const best = benchmarks.exercises.get(key) || { name: entry.name || key, load: 0, volume: 0, estimated1RM: 0, reps: new Map() };
      ['load', 'volume', 'estimated1RM'].forEach(type => { best[type] = Math.max(best[type], entry[type]); });
      entry.reps.forEach((reps, load) => best.reps.set(load, Math.max(best.reps.get(load) || 0, reps)));
      benchmarks.exercises.set(key, best);
    });
};

export const buildRecordBenchmarks = workouts => {
  const benchmarks = { exercises: new Map(), workoutVolume: 0 };
  (workouts || []).forEach(workout => addWorkoutToBenchmarks(benchmarks, workout));
  return benchmarks;
};

export const findWorkoutRecords = (exercises, benchmarks) => {
  const { entries, totalVolume } = summarize(exercises);
  const records = [];
  entries.forEach((entry, key) => {
    const best = benchmarks.exercises.get(key);
    if (!best) return;
    ['load', 'volume', 'estimated1RM'].forEach(type => {
      if (best[type] > 0 && round(entry[type]) > round(best[type])) {
        records.push({ exerciseKey: key, exerciseName: entry.name, type, value: round(entry[type]), previous: round(best[type]), unit: 'kg' });
      }
    });
    entry.reps.forEach((reps, load) => {
      const previous = best.reps.get(load);
      if (previous && reps > previous) {
        records.push({ exerciseKey: key, exerciseName: entry.name, type: 'reps', value: reps, previous, unit: 'reps', load: Number(load) });
      }
    });
  });
  if (benchmarks.workoutVolume > 0 && round(totalVolume) > round(benchmarks.workoutVolume)) {
    records.push({ type: 'workoutVolume', value: round(totalVolume), previous: round(benchmarks.workoutVolume), unit: 'kg' });
  }
  return records;
};

export const getSavedWorkoutRecords = (workout, workouts) => {
  if (!workout) return [];
  if (Array.isArray(workout.records)) return workout.records;
  const time = item => new Date(item.completedAt || item.date).getTime() || 0;
  const earlier = (workouts || []).filter(item => item.id !== workout.id
    && (time(item) < time(workout) || (time(item) === time(workout) && String(item.id) < String(workout.id))));
  return findWorkoutRecords(workout.exercises, buildRecordBenchmarks(earlier));
};

export const buildWorkoutRecordIndex = workouts => {
  const index = new Map();
  const benchmarks = buildRecordBenchmarks([]);
  const time = item => new Date(item.completedAt || item.date).getTime() || 0;
  [...(workouts || [])].sort((a, b) => time(a) - time(b) || String(a.id).localeCompare(String(b.id)))
    .forEach(workout => {
      index.set(workout.id, Array.isArray(workout.records) ? workout.records
        : findWorkoutRecords(workout.exercises, benchmarks));
      addWorkoutToBenchmarks(benchmarks, workout);
    });
  return index;
};
