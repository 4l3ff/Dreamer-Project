// Older built-in entries stored supporting muscles in the same field.
// Their first group is the primary group. RepDB and custom entries have a
// separate secondary field, so retain all groups explicitly marked primary.
export const getPrimaryMuscleGroups = (exercise) => {
  if (typeof exercise?.muscleGroup !== 'string') return [];
  const groups = exercise.muscleGroup
    .split(/,|·|\/|\se\s/i)
    .map(group => group.trim())
    .filter(Boolean);
  const catalogId = String(exercise.exerciseId || exercise.id || '');
  return catalogId.startsWith('builtin_') && !exercise.secondaryMuscleGroup ? groups.slice(0, 1) : groups;
};
