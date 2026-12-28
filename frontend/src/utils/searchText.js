export const normalizeSearch = value => String(value ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();

export const matchesExercise = (exercise, query) => {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const text = normalizeSearch([exercise.name, exercise.muscleGroup, exercise.secondaryMuscleGroup,
    exercise.equipment, exercise.description].filter(Boolean).join(' '));
  return words.every(word => text.includes(word));
};
