const REP_COUNT_SLUGS = {
  'supino reto': 'bench-press',
  'pullover': 'dumbbell-pullover',
  'supino inclinado com halteres': 'incline-bench-press',
  'supino inclinado': 'incline-bench-press',
  'crossover polia': 'cable-crossover',
  'crucifixo': 'dumbbell-fly',
  'flexão de braço': 'push-up',
  'tríceps pulley': 'triceps-pushdown',
  'puxada frontal': 'lat-pulldown',
  'remada baixa': 'seated-cable-row',
  'desenvolvimento com halteres': 'dumbbell-shoulder-press',
  'rosca direta': 'barbell-biceps-curl',
  'rosca direta com halteres': 'dumbbell-biceps-curl',
  'tríceps testa barra': 'overhead-triceps-extension',
  'francês duplo': 'overhead-triceps-extension',
  'coice na polia': 'glute-kickback',
  'bike': 'stationary-bike',
  'agachamento livre': 'squat',
  'afundo com halter': 'dumbbell-reverse-lunge',
  'levantamento terra': 'deadlift',
  'terra sumô': 'sumo-deadlift',
  'leg press 45°': 'leg-press',
  'extensora': 'leg-extension',
  'panturrilha': 'standing-calf-raise',
  'mobilidade/estabilidade superior': 'arm-circles',
  'puxada alta com pegada supinada': 'reverse-grip-lat-pulldown',
  'remada sentada pronada': 'seated-cable-row',
  'remada cavalinho': 't-bar-row',
  'pulldown': 'straight-arm-pulldown',
  'rosca simultânea': 'dumbbell-biceps-curl',
  'rosca alternada com halteres': 'dumbbell-biceps-curl',
  'rosca direta barra w': 'ez-bar-curl',
  'rosca alternada martelo halter': 'hammer-curl',
  'rosca scott': 'preacher-curl',
  'elevação pélvica': 'hip-thrust',
  'glúteo máximo': 'glute-kickback',
  'cadeira flexora': 'seated-leg-curl',
  'flexão em pé': 'standing-leg-curl',
  'flexora em pé': 'standing-leg-curl',
  'panturrilha leg 45°': 'calf-press',
  'panturrilha no leg press 45°': 'calf-press',
  'stiff': 'romanian-deadlift',
  'elevação de ombro diagonal': 'front-raise',
  'desenvolvimento barra': 'overhead-press',
  'desenvolvimento arnold': 'arnold-press',
  'remada vertical halteres': 'dumbbell-upright-row',
  'trapézio polia': 'cable-shrug',
  'abdominal no bosu': 'crunch',
  'caminhada lateral com faixa': 'lateral-band-walk',
  'afundo reverso com barra': 'dumbbell-reverse-lunge',
  'elevação de joelhos no banco': 'hanging-knee-raise',
  'remada curvada com halteres': 'dumbbell-row',
  'gato-vaca': 'cat-cow-stretch',
  'rosca martelo cruzada': 'cross-body-hammer-curl',
  'crucifixo declinado com halteres': 'decline-dumbbell-fly',
  'rosca spider com barra w': 'spider-curl',
  'remada alta com barra w': 'upright-row',
  'agachamento frontal': 'front-squat',
  'ponte de glúteos': 'glute-bridge',
  'rosca inclinada com halteres': 'incline-dumbbell-curl',
  'supino inclinado com halteres': 'incline-dumbbell-press',
  'remada ajoelhada na polia': 'seated-cable-row',
  'crucifixo na máquina': 'machine-chest-fly',
  'escalador': 'mountain-climbers',
  'remada unilateral com kettlebell': 'kettlebell-row',
  'barra fixa': 'pull-up',
  'remo ergométrico': 'rowing-machine',
  'corrida': 'running',
  'elevação lateral deitado': 'side-lying-lateral-raise',
  'tríceps unilateral na polia': 'triceps-pushdown',
  'agachamento unilateral no banco': 'pistol-squat',
  'agachamento frontal no smith': 'smith-machine-front-squat',
  'thruster com barra': 'thruster',
};

const slugify = value => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

export const getRepCountUrl = (exercise) => {
  const normalizedName = exercise?.name?.trim().toLocaleLowerCase();
  const slug = REP_COUNT_SLUGS[normalizedName]
    || exercise?.repCountSlug
    || (exercise?.sourceId && exercise.sourceId !== 'running' ? exercise.sourceId : null)
    || slugify(exercise?.name || '');
  return slug ? `https://www.repcountapp.com/exercises/${slug}` : 'https://www.repcountapp.com/exercises';
};

export const getExerciseReferenceUrl = (exercise) => {
  if (exercise?.referenceDisabled || exercise?.id === 'builtin_triceps_kickback') return null;
  if (typeof exercise?.customUrl === 'string' && exercise.customUrl.trim()) {
    try {
      const url = new URL(exercise.customUrl);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch (error) {
      console.error('Invalid custom exercise URL:', error);
    }
  }
  return getRepCountUrl(exercise);
};
