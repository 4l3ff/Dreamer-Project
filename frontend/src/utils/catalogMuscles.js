import { applyCatalogMedia } from './catalogMedia';

// Primary movers and assisting muscles for the built-in catalog.
export const BUILTIN_MUSCLES = {
  supino_reto: ['Peitoral', 'Tríceps, deltoide anterior'],
  agachamento_livre: ['Quadríceps, glúteo máximo', 'Adutores, eretores da coluna, abdômen'],
  levantamento_terra: ['Glúteo máximo, posteriores da coxa', 'Eretores da coluna, trapézio, antebraços'],
  leg_press: ['Quadríceps, glúteo máximo', 'Adutores, posteriores da coxa'],
  puxada_frontal: ['Grande dorsal', 'Bíceps, romboides, deltoide posterior'],
  remada_baixa: ['Grande dorsal, romboides', 'Bíceps, deltoide posterior, trapézio'],
  desenvolvimento_halteres: ['Deltoides', 'Tríceps, trapézio'],
  rosca_direta: ['Bíceps', 'Braquial, braquiorradial'],
  triceps_pulley: ['Tríceps', 'Ancôneo'],
  pullover: ['Grande dorsal, peitoral', 'Serrátil anterior, tríceps'],
  crossover_polia: ['Peitoral', 'Deltoide anterior, serrátil anterior'],
  crucifixo: ['Peitoral', 'Deltoide anterior, serrátil anterior'],
  push_up: ['Peitoral', 'Tríceps, deltoide anterior, serrátil anterior'],
  triceps_kickback: ['Tríceps', 'Deltoide posterior, ancôneo'],
  skullcrusher: ['Tríceps', 'Ancôneo'],
  french_press: ['Tríceps', 'Ancôneo'],
  bike: ['Quadríceps', 'Glúteo máximo, posteriores da coxa, panturrilhas'],
  dumbbell_lunge: ['Quadríceps, glúteo máximo', 'Glúteo médio, adutores, posteriores da coxa'],
  sumo_deadlift: ['Glúteo máximo, adutores', 'Quadríceps, posteriores da coxa, eretores da coluna'],
  leg_extension: ['Quadríceps', 'Abdômen (estabilização)'],
  calf_raise: ['Gastrocnêmio, sóleo', 'Fibulares'],
  mobility_upper: ['Deltoides, trapézio', 'Serrátil anterior, manguito rotador'],
  seated_row_pronated: ['Grande dorsal, romboides', 'Bíceps, deltoide posterior, trapézio'],
  cavalinho_row: ['Grande dorsal, romboides', 'Bíceps, deltoide posterior, trapézio'],
  pulldown: ['Grande dorsal', 'Redondo maior, cabeça longa do tríceps'],
  simultaneous_curl: ['Bíceps', 'Braquial, braquiorradial'],
  ez_bar_curl: ['Bíceps', 'Braquial, braquiorradial'],
  alternating_hammer_curl: ['Braquial, braquiorradial', 'Bíceps'],
  scott_curl: ['Bíceps', 'Braquial, braquiorradial'],
  hip_thrust: ['Glúteo máximo', 'Posteriores da coxa, adutores'],
  glute_max: ['Glúteo máximo', 'Posteriores da coxa, glúteo médio'],
  lying_leg_curl: ['Posteriores da coxa', 'Gastrocnêmio'],
  standing_leg_curl: ['Posteriores da coxa', 'Gastrocnêmio'],
  leg_press_calf: ['Gastrocnêmio, sóleo', 'Fibulares'],
  stiff: ['Posteriores da coxa, glúteo máximo', 'Eretores da coluna, adutores'],
  diagonal_shoulder_raise: ['Deltoides', 'Supraespinhal, trapézio'],
  barbell_shoulder_press: ['Deltoides', 'Tríceps, trapézio'],
  arnold_press: ['Deltoides', 'Tríceps, trapézio'],
  dumbbell_upright_row: ['Deltoide lateral, trapézio', 'Bíceps, braquiorradial'],
  cable_trap_raise: ['Trapézio', 'Elevador da escápula'],
  band_biceps_curl: ['Bíceps', 'Braquial, braquiorradial'],
  triceps_kickback_unilateral: ['Tríceps', 'Ancôneo, deltoide posterior (estabilização)'],
  romanian_deadlift: ['Posteriores da coxa, glúteo máximo', 'Eretores da coluna, adutores, antebraços'],
  hammer_curl: ['Braquial, braquiorradial', 'Bíceps'],
};

export const getBuiltinMuscles = id => BUILTIN_MUSCLES[String(id || '').replace(/^builtin_/, '')];

export const fillCatalogMuscles = (exercise, original) => {
  const muscles = getBuiltinMuscles(exercise.id);
  if (muscles && String(exercise.id).startsWith('builtin_')) {
    const [primary, secondary] = muscles;
    const legacyPrimary = !exercise.muscleGroup || exercise.muscleGroup === original?.muscleGroup;
    const result = { ...exercise };
    if (legacyPrimary) result.muscleGroup = primary;
    if (!String(result.secondaryMuscleGroup || '').trim()) result.secondaryMuscleGroup = secondary;
    return result;
  }
  if (String(exercise.id).startsWith('repdb_') && !String(exercise.secondaryMuscleGroup || '').trim()) {
    return { ...exercise, secondaryMuscleGroup: original?.secondaryMuscleGroup || '' };
  }
  return exercise;
};

const normalizeName = name => String(name || '').trim().toLocaleLowerCase('pt-BR');

export const createMuscleLookup = catalog => {
  const byId = new Map(catalog.map(exercise => [exercise.id, exercise]));
  const byName = new Map();
  catalog.forEach(exercise => {
    const name = normalizeName(exercise.name);
    byName.set(name, byName.has(name) ? null : exercise);
  });
  return { byId, byName };
};

export const fillSnapshotMuscles = (exercise, lookup) => {
  if (!exercise) return exercise;
  exercise = applyCatalogMedia(exercise);
  const catalog = lookup.byId.get(exercise.exerciseId || exercise.id)
    || lookup.byName.get(normalizeName(exercise.name));
  if (!catalog) return exercise;
  let result = exercise;
  if (!String(exercise.secondaryMuscleGroup || '').trim() && catalog.secondaryMuscleGroup) {
    result = { ...result,
      muscleGroup: !exercise.muscleGroup || String(catalog.id).startsWith('builtin_')
        ? (catalog.muscleGroup || exercise.muscleGroup) : exercise.muscleGroup,
      secondaryMuscleGroup: catalog.secondaryMuscleGroup };
  }
  if (!result.media && !result.image && catalog.media) {
    result = { ...result, media: catalog.media, image: catalog.image || catalog.media,
      poster: catalog.poster || null, mediaType: catalog.mediaType || null };
  }
  return result;
};
