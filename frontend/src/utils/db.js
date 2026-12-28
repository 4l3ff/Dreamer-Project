// IndexedDB configuration for Dreamer PWA
import repDbExercises from '../repDbExercises';
import exerciseMediaManifest from '../exerciseMediaManifest.json';
import { applyCatalogMedia } from './catalogMedia';
import { fillCatalogMuscles, createMuscleLookup, fillSnapshotMuscles } from './catalogMuscles';
import { catalogAdditions } from './catalogAdditions';

const DB_NAME = 'DreamerDB';
const DB_VERSION = 2;
const STORE_NAMES = ['workouts', 'routines', 'exercises', 'folders', 'measurements', 'userProfile'];
export const isCatalogExercise = exercise => /^(builtin_|repdb_)/.test(String(exercise?.id || ''));
const HIDDEN_CATALOG_KEY = 'dreamer.hiddenCatalogIds';
const getHiddenCatalogIds = () => {
  try { return new Set(JSON.parse(localStorage.getItem(HIDDEN_CATALOG_KEY) || '[]')); }
  catch { return new Set(); }
};
const DEFAULT_EXERCISES = [
  {
    id: 'builtin_supino_reto',
    name: 'Supino reto',
    muscleGroup: 'Peito, tríceps e ombros',
    equipment: 'Barra e banco reto',
    description: 'Exercício composto para fortalecer principalmente o peitoral.',
    instructions: 'Deite no banco, mantenha os pés apoiados e as escápulas firmes. Desça a barra com controle até próximo ao peito e empurre de volta sem travar os cotovelos.',
    media: '/exercises/exercisesdb/bench-press.mp4',
    image: '/exercises/exercisesdb/bench-press.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/bench-press-poster.jpg',
  },
  {
    id: 'builtin_agachamento_livre',
    name: 'Agachamento livre',
    muscleGroup: 'Quadríceps, glúteos e posteriores',
    equipment: 'Barra e rack',
    description: 'Movimento composto para força e desenvolvimento das pernas.',
    instructions: 'Com ou sem carga, apoie os pés no chão e mantenha o tronco firme. Flexione quadris e joelhos até uma amplitude confortável, mantendo-os alinhados com os pés. Empurre o chão para voltar sem travar os joelhos.',
    media: '/exercises/exercisesdb/bodyweight-squat.mp4',
    image: '/exercises/exercisesdb/bodyweight-squat.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/bodyweight-squat-poster.jpg',
  },
  {
    id: 'builtin_levantamento_terra',
    name: 'Levantamento terra',
    muscleGroup: 'Posteriores, glúteos e costas',
    equipment: 'Barra e anilhas',
    description: 'Movimento composto de força para a cadeia posterior.',
    instructions: 'Com a barra próxima às canelas, firme o abdômen e mantenha a coluna neutra. Estenda quadris e joelhos juntos; desça a barra com controle.',
    media: '/exercises/exercisesdb/conventional-deadlift.mp4',
    image: '/exercises/exercisesdb/conventional-deadlift.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/conventional-deadlift-poster.jpg',
  },
  {
    id: 'builtin_leg_press',
    name: 'Leg press 45°',
    muscleGroup: 'Quadríceps e glúteos',
    equipment: 'Máquina leg press',
    description: 'Exercício de empurrar para trabalhar a parte inferior do corpo.',
    instructions: 'Apoie os pés na plataforma e mantenha o quadril no encosto. Desça até uma amplitude confortável sem tirar a lombar do apoio e empurre sem travar os joelhos.',
    media: '/exercises/exercisesdb/leg-press.mp4',
    image: '/exercises/exercisesdb/leg-press.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/leg-press-poster.jpg',
  },
  {
    id: 'builtin_puxada_frontal',
    name: 'Puxada frontal',
    muscleGroup: 'Grande dorsal',
    secondaryMuscleGroup: 'Bíceps, romboides e deltoide posterior',
    equipment: 'Polia alta e barra',
    description: 'Exercício de puxada vertical para as costas.',
    instructions: 'Sente-se com as coxas firmes sob o apoio. Puxe a barra em direção à parte alta do peito, mantendo o tronco estável, e retorne devagar.',
    media: '/exercises/exercisesdb/lat-pulldown.mp4',
    image: '/exercises/exercisesdb/lat-pulldown.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/lat-pulldown-poster.jpg',
  },
  {
    id: 'builtin_remada_baixa',
    name: 'Remada baixa',
    muscleGroup: 'Grande dorsal e romboides',
    secondaryMuscleGroup: 'Bíceps e deltoide posterior',
    equipment: 'Polia baixa e puxador',
    description: 'Exercício de puxada horizontal para as costas.',
    instructions: 'Sente-se com a coluna neutra e os braços estendidos. Puxe o acessório em direção ao abdômen sem balançar o tronco e volte com controle.',
    media: '/exercises/exercisesdb/seated-cable-row.mp4',
    image: '/exercises/exercisesdb/seated-cable-row.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/seated-cable-row-poster.jpg',
  },
  {
    id: 'builtin_desenvolvimento_halteres',
    name: 'Desenvolvimento com halteres',
    muscleGroup: 'Ombros e tríceps',
    equipment: 'Halteres e banco',
    description: 'Exercício de empurrar vertical para os ombros.',
    instructions: 'Sente-se com os halteres na altura dos ombros. Empurre para cima com controle e retorne até uma amplitude confortável, mantendo o tronco firme.',
    media: '/exercises/exercisesdb/dumbbell-shoulder-press.mp4',
    image: '/exercises/exercisesdb/dumbbell-shoulder-press.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/dumbbell-shoulder-press-poster.jpg',
  },
  {
    id: 'builtin_rosca_direta',
    name: 'Rosca direta',
    muscleGroup: 'Bíceps e antebraços',
    equipment: 'Barra ou halteres',
    description: 'Exercício de flexão do cotovelo para os bíceps.',
    instructions: 'Mantenha os cotovelos próximos ao corpo. Flexione os braços sem balançar o tronco e desça o peso lentamente.',
    media: '/exercises/exercisesdb/barbell-biceps-curl.mp4',
    image: '/exercises/exercisesdb/barbell-biceps-curl.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/barbell-biceps-curl-poster.jpg',
  },
  {
    id: 'builtin_triceps_pulley',
    name: 'Tríceps pulley',
    muscleGroup: 'Tríceps',
    equipment: 'Polia alta e barra ou corda',
    description: 'Exercício de extensão do cotovelo para os tríceps.',
    instructions: 'Mantenha os cotovelos junto ao corpo. Estenda os braços para baixo sem mover os ombros e retorne devagar.',
    media: '/exercises/exercisesdb/triceps-pushdown.mp4',
    image: '/exercises/exercisesdb/triceps-pushdown.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/triceps-pushdown-poster.jpg',
  },
  {
    id: 'builtin_pullover',
    name: 'Pullover',
    muscleGroup: 'Peitoral e dorsais',
    equipment: 'Halter e banco',
    description: 'Exercício de extensão dos ombros que trabalha o peitoral e os dorsais.',
    instructions: 'Deite no banco com os pés apoiados e segure um halter sobre o peito. Leve-o para trás da cabeça com os cotovelos levemente flexionados e retorne com controle.',
    media: '/exercises/exercisesdb/dumbbell-pullover.mp4',
    image: '/exercises/exercisesdb/dumbbell-pullover.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/dumbbell-pullover-poster.jpg',
  },
  {
    id: 'builtin_crossover_polia',
    name: 'Crossover polia',
    muscleGroup: 'Peitoral',
    equipment: 'Polias',
    description: 'Exercício de adução dos braços na polia para trabalhar o peitoral.',
    instructions: 'Fique entre as polias e segure os puxadores. Com leve flexão dos cotovelos, traga as mãos à frente do corpo e retorne lentamente.',
  },
  {
    id: 'builtin_crucifixo',
    name: 'Crucifixo',
    muscleGroup: 'Peitoral',
    equipment: 'Halteres e banco',
    description: 'Movimento de abertura e fechamento dos braços para trabalhar o peitoral.',
    instructions: 'Deite no banco com os halteres acima do peito e os cotovelos levemente flexionados. Abra os braços até uma amplitude confortável e retorne sem bater os halteres.',
  },
  {
    id: 'builtin_push_up',
    name: 'Flexão de braço',
    muscleGroup: 'Peitoral, tríceps e ombros',
    equipment: 'Peso corporal',
    description: 'Exercício de empurrar com o peso corporal que fortalece o tronco e os braços.',
    instructions: 'Apoie as mãos um pouco além da largura dos ombros e mantenha o corpo alinhado. Desça o peito com controle e empurre o chão para voltar.',
  },
  {
    id: 'builtin_triceps_kickback',
    name: 'Coice duplo',
    muscleGroup: 'Tríceps',
    equipment: 'Halteres',
    description: 'Extensão dos cotovelos com os braços junto ao tronco para trabalhar o tríceps.',
    instructions: 'Incline o tronco com a coluna neutra e mantenha os cotovelos junto ao corpo. Estenda os dois braços para trás e retorne devagar.',
  },
  {
    id: 'builtin_skullcrusher',
    name: 'Tríceps testa barra',
    muscleGroup: 'Tríceps',
    equipment: 'Barra e banco',
    description: 'Extensão de cotovelos deitado para fortalecer o tríceps.',
    instructions: 'Deite no banco e segure a barra acima do peito. Flexione os cotovelos levando a barra em direção à testa sem movimentar os braços e estenda novamente.',
  },
  {
    id: 'builtin_french_press',
    name: 'Francês duplo',
    muscleGroup: 'Tríceps',
    equipment: 'Halter',
    description: 'Extensão dos cotovelos acima da cabeça com foco no tríceps.',
    instructions: 'Segure um halter com as duas mãos acima da cabeça. Flexione os cotovelos levando o peso atrás da cabeça e estenda sem arquear a lombar.',
  },
  {
    id: 'builtin_bike',
    name: 'Bike',
    muscleGroup: 'Quadríceps e sistema cardiovascular',
    equipment: 'Bicicleta ergométrica',
    description: 'Atividade cardiovascular de baixo impacto realizada em bicicleta ergométrica.',
    instructions: 'Ajuste o banco para manter uma leve flexão do joelho no ponto mais baixo da pedalada. Mantenha ritmo e resistência adequados ao seu condicionamento.',
  },
  {
    id: 'builtin_dumbbell_lunge',
    name: 'Afundo com halter',
    muscleGroup: 'Quadríceps e glúteos',
    equipment: 'Halteres',
    description: 'Exercício unilateral para fortalecer pernas e glúteos.',
    instructions: 'Segure os halteres ao lado do corpo e dê um passo à frente. Flexione os joelhos mantendo o tronco estável e empurre o chão para voltar; alterne os lados.',
  },
  {
    id: 'builtin_sumo_deadlift',
    name: 'Terra sumô',
    muscleGroup: 'Glúteos, posteriores e adutores',
    equipment: 'Barra e anilhas',
    description: 'Levantamento terra com base ampla, enfatizando glúteos e adutores.',
    instructions: 'Posicione os pés afastados e as mãos dentro das pernas. Mantenha a coluna neutra, firme o abdômen e estenda quadris e joelhos para levantar a barra; desça com controle.',
  },
  {
    id: 'builtin_leg_extension',
    name: 'Extensora',
    muscleGroup: 'Quadríceps',
    equipment: 'Cadeira extensora',
    description: 'Exercício isolador de extensão dos joelhos para o quadríceps.',
    instructions: 'Ajuste o encosto e o rolo da máquina. Estenda os joelhos sem impulsionar o tronco e retorne lentamente.',
  },
  {
    id: 'builtin_calf_raise',
    name: 'Panturrilha',
    muscleGroup: 'Panturrilhas',
    equipment: 'Máquina ou peso corporal',
    description: 'Elevação dos calcanhares para fortalecer a panturrilha.',
    instructions: 'Apoie a parte da frente dos pés e deixe os calcanhares livres. Eleve-os o máximo que conseguir e desça controlando o alongamento.',
  },
  {
    id: 'builtin_mobility_upper',
    name: 'Mobilidade/estabilidade superior',
    muscleGroup: 'Ombros e parte superior do tronco',
    equipment: 'Peso corporal ou faixa elástica',
    description: 'Sequência de movimentos controlados para mobilidade e estabilidade da parte superior do corpo.',
    instructions: 'Faça movimentos confortáveis de ombros, escápulas e coluna torácica, priorizando controle e amplitude sem dor.',
  },
  {
    id: 'builtin_seated_row_pronated',
    name: 'Remada sentada pronada',
    muscleGroup: 'Grande dorsal e romboides',
    secondaryMuscleGroup: 'Bíceps e deltoide posterior',
    equipment: 'Polia baixa e puxador',
    description: 'Remada sentada com pegada pronada para fortalecer costas e parte posterior dos ombros.',
    instructions: 'Sente-se com a coluna neutra e segure o puxador com as palmas voltadas para baixo. Puxe em direção ao abdômen sem balançar o tronco e retorne com controle.',
    media: '/exercises/exercisesdb/seated-cable-row.mp4',
    image: '/exercises/exercisesdb/seated-cable-row.mp4',
    mediaType: 'video/mp4',
  },
  {
    id: 'builtin_cavalinho_row',
    name: 'Remada cavalinho',
    muscleGroup: 'Costas e bíceps',
    equipment: 'Barra e anilha',
    description: 'Remada inclinada com a barra presa em uma das extremidades.',
    instructions: 'Com a coluna neutra e o tronco inclinado, segure a barra e puxe em direção ao abdômen. Abaixe lentamente sem perder a postura.',
  },
  {
    id: 'builtin_pulldown',
    name: 'Pulldown',
    muscleGroup: 'Dorsais',
    equipment: 'Polia alta e barra',
    description: 'Extensão dos ombros na polia para trabalhar os dorsais.',
    instructions: 'Fique de frente para a polia e segure a barra com os braços estendidos. Puxe em direção às coxas mantendo os cotovelos levemente flexionados e retorne devagar.',
  },
  {
    id: 'builtin_simultaneous_curl',
    name: 'Rosca alternada com halteres',
    muscleGroup: 'Bíceps',
    equipment: 'Halteres',
    description: 'Flexão alternada dos cotovelos com halteres para treinar cada braço separadamente.',
    instructions: 'Segure um halter em cada mão e mantenha os cotovelos próximos ao corpo. Flexione um braço sem balançar o tronco enquanto o outro permanece estendido. Desça com controle e alterne os lados.',
  },
  {
    id: 'builtin_ez_bar_curl',
    name: 'Rosca direta barra W',
    muscleGroup: 'Bíceps e antebraços',
    equipment: 'Barra W',
    description: 'Rosca direta com barra W para trabalhar os bíceps com uma pegada confortável.',
    instructions: 'Segure a barra W com os cotovelos junto ao corpo. Flexione os braços sem balançar o tronco e retorne lentamente.',
    media: '/exercises/exercisesdb/barbell-biceps-curl.mp4',
    image: '/exercises/exercisesdb/barbell-biceps-curl.mp4',
    mediaType: 'video/mp4',
    poster: '/exercises/exercisesdb/barbell-biceps-curl-poster.jpg',
  },
  {
    id: 'builtin_alternating_hammer_curl',
    name: 'Rosca alternada martelo halter',
    muscleGroup: 'Braquial e bíceps',
    equipment: 'Halteres',
    description: 'Flexão alternada dos cotovelos com pegada neutra.',
    instructions: 'Segure os halteres com as palmas voltadas uma para a outra. Flexione um braço sem girar o punho, abaixe com controle e alterne.',
  },
  {
    id: 'builtin_scott_curl',
    name: 'Rosca Scott',
    muscleGroup: 'Bíceps',
    equipment: 'Banco Scott e barra ou halteres',
    description: 'Rosca com os braços apoiados para reduzir o impulso e isolar os bíceps.',
    instructions: 'Apoie os braços no banco Scott e segure a barra ou os halteres. Flexione os cotovelos sem tirar os braços do apoio e desça lentamente.',
  },
  {
    id: 'builtin_hip_thrust',
    name: 'Elevação pélvica',
    muscleGroup: 'Glúteo máximo',
    equipment: 'Banco e barra ou peso corporal',
    description: 'Extensão do quadril para fortalecer principalmente os glúteos.',
    instructions: 'Apoie a parte superior das costas no banco e mantenha os pés firmes. Eleve o quadril contraindo os glúteos, sem arquear a lombar, e desça com controle.',
  },
  {
    id: 'builtin_glute_max',
    name: 'Coice na polia',
    muscleGroup: 'Glúteo máximo',
    equipment: 'Polia ou máquina',
    description: 'Extensão do quadril com foco no glúteo máximo.',
    instructions: 'Mantenha o tronco estável e estenda o quadril contra a resistência, contraindo o glúteo. Retorne devagar sem girar a pelve.',
  },
  {
    id: 'builtin_lying_leg_curl',
    name: 'Cadeira flexora',
    muscleGroup: 'Posteriores da coxa',
    equipment: 'Cadeira flexora',
    description: 'Flexão dos joelhos na máquina para fortalecer os posteriores da coxa.',
    instructions: 'Ajuste os rolos e mantenha o quadril apoiado. Flexione os joelhos contraindo os posteriores e retorne lentamente.',
  },
  {
    id: 'builtin_standing_leg_curl',
    name: 'Flexora em pé',
    muscleGroup: 'Posteriores da coxa',
    equipment: 'Cadeira flexora em pé ou polia',
    description: 'Flexão unilateral do joelho para trabalhar os posteriores da coxa.',
    instructions: 'Mantenha o tronco estável e flexione um joelho aproximando o calcanhar dos glúteos. Retorne lentamente e troque de perna.',
  },
  {
    id: 'builtin_leg_press_calf',
      name: 'Panturrilha no leg press 45°',
    muscleGroup: 'Panturrilhas',
    equipment: 'Leg press 45°',
    description: 'Elevação dos calcanhares no leg press para trabalhar as panturrilhas.',
    instructions: 'Posicione a ponta dos pés na plataforma com os joelhos levemente flexionados. Desça os calcanhares e depois eleve-os sem travar os joelhos.',
  },
  {
    id: 'builtin_stiff',
    name: 'Stiff',
    muscleGroup: 'Posteriores da coxa e glúteos',
    equipment: 'Barra ou halteres',
    description: 'Movimento de dobradiça do quadril para fortalecer a cadeia posterior.',
    instructions: 'Segure a carga à frente das coxas, mantenha os joelhos levemente flexionados e a coluna neutra. Leve o quadril para trás até alongar os posteriores e retorne contraindo os glúteos.',
  },
  {
    id: 'builtin_diagonal_shoulder_raise',
    name: 'Elevação de ombro diagonal',
    muscleGroup: 'Deltoides',
    equipment: 'Halter ou polia',
    description: 'Elevação do braço em plano diagonal para trabalhar os ombros com controle.',
    instructions: 'Mantenha o tronco estável e o cotovelo levemente flexionado. Eleve o braço em diagonal até uma amplitude confortável e desça devagar.',
  },
  {
    id: 'builtin_barbell_shoulder_press',
    name: 'Desenvolvimento barra',
    muscleGroup: 'Ombros e tríceps',
    equipment: 'Barra e suporte',
    description: 'Desenvolvimento vertical com barra para fortalecer ombros e tríceps.',
    instructions: 'Segure a barra na altura dos ombros com o tronco firme. Empurre-a acima da cabeça sem arquear a lombar e retorne com controle.',
  },
  {
    id: 'builtin_arnold_press',
    name: 'Desenvolvimento Arnold',
    muscleGroup: 'Ombros e tríceps',
    equipment: 'Halteres',
    description: 'Desenvolvimento com rotação dos antebraços para trabalhar os ombros.',
    instructions: 'Comece com os halteres à frente dos ombros e as palmas voltadas para você. Gire as mãos enquanto empurra para cima e reverta o movimento ao descer.',
  },
  {
    id: 'builtin_dumbbell_upright_row',
    name: 'Remada vertical halteres',
    muscleGroup: 'Ombros e trapézio',
    equipment: 'Halteres',
    description: 'Puxada vertical com halteres para trabalhar deltoides e trapézio.',
    instructions: 'Segure os halteres à frente das coxas e puxe-os para cima conduzindo com os cotovelos, sem ultrapassar uma amplitude confortável. Desça devagar.',
  },
  {
    id: 'builtin_cable_trap_raise',
    name: 'Trapézio polia',
    muscleGroup: 'Trapézio',
    equipment: 'Polia baixa',
    description: 'Encolhimento dos ombros contra a resistência da polia.',
    instructions: 'Segure o puxador com os braços estendidos. Eleve os ombros em direção às orelhas sem girá-los e retorne lentamente.',
  },
  {
    id: 'builtin_band_biceps_curl',
    name: 'Rosca com faixa elástica',
    muscleGroup: 'Bíceps',
    equipment: 'Faixa elástica',
    description: 'Flexão dos cotovelos contra a resistência da faixa.',
    instructions: 'Flexione os cotovelos e leve as mãos em direção aos ombros. Mantenha os braços junto ao corpo e retorne devagar, sem deixar a faixa escapar.',
    customUrl: 'https://www.repcountapp.com/pt-br/exercises/band-biceps-curl',
  },
  {
    id: 'builtin_triceps_kickback_unilateral',
    name: 'Tríceps coice unilateral com halter',
    muscleGroup: 'Tríceps',
    equipment: 'Halter e banco',
    description: 'Extensão unilateral do cotovelo com apoio no banco.',
    instructions: 'Mantenha o braço junto ao tronco e estenda o cotovelo levando o halter para trás. Flexione com controle, sem balançar o braço. Repita do outro lado.',
    customUrl: 'https://www.repcountapp.com/pt-br/exercises/tricep-kickback',
  },
  {
    id: 'builtin_romanian_deadlift',
    name: 'Levantamento terra romeno',
    muscleGroup: 'Posteriores da coxa, glúteo máximo',
    equipment: 'Barra ou halteres',
    description: 'Dobradiça de quadril com os joelhos levemente flexionados.',
    instructions: 'Leve o quadril para trás mantendo a carga próxima às pernas e a coluna neutra. Desça até sentir um alongamento confortável nos posteriores e volte estendendo o quadril.',
  },
  {
    id: 'builtin_hammer_curl',
    name: 'Rosca martelo com halteres',
    muscleGroup: 'Braquial, braquiorradial',
    equipment: 'Halteres',
    description: 'Flexão dos cotovelos com pegada neutra.',
    instructions: 'Flexione os cotovelos mantendo as palmas voltadas uma para a outra. Suba os halteres sem balançar o tronco e desça devagar.',
  },
  ...catalogAdditions,
];

// Remove only the demonstration files shipped by the previous release.
export const removeLegacyExerciseMedia = exercise => {
  if (!exercise || typeof exercise !== 'object') return exercise;
  const legacyPath = value => typeof value === 'string' && (
    /^\/exercises\/exercisesdb\/diagram-[a-z-]+(?:-poster)?\.svg$/.test(value)
    || /^\/exercises\/exercisesdb\/(?:alternating-dumbbell-curl|band-biceps-curl|calf-press)(?:-poster)?\.svg$/.test(value)
  );
  const result = { ...exercise };
  ['media', 'image', 'poster'].forEach(field => {
    if (legacyPath(result[field])) result[field] = null;
  });
  if (result.media === '/exercises/exercisesdb/triceps-coice-com-halteres.gif'
    && exerciseMediaManifest.builtin_triceps_kickback?.media !== result.media) {
    result.media = null;
    result.image = null;
    result.poster = null;
  }
  if (result.media !== exercise.media && !result.media) result.mediaType = null;
  return Object.keys(result).every(key => result[key] === exercise[key]) ? exercise : result;
};

const prepareCatalogExercise = (exercise, original) => {
  let result = fillCatalogMuscles(removeLegacyExerciseMedia(exercise), original);
  const id = result.id;
  if (id === 'builtin_ez_bar_curl' && result.media === '/exercises/exercisesdb/barbell-biceps-curl.mp4') {
    result = { ...result, media: null, image: null, poster: null, mediaType: null };
  }
  if (id === 'builtin_triceps_kickback') {
    result = { ...result, referenceDisabled: true, customUrl: null };
  }
  if (id === 'builtin_simultaneous_curl') {
    result = { ...result, customUrl: 'https://www.repcountapp.com/pt-br/exercises/band-biceps-curl',
      referenceLabel: 'Referência da variação com faixa elástica' };
  }
  if (id === 'builtin_leg_press_calf') {
    if (result.name === 'Panturrilha leg 45°') result = { ...result, name: 'Panturrilha no leg press 45°' };
    if (!result.customUrl || result.customUrl === 'https://www.repcountapp.com/exercises/standing-calf-raise') {
      result = { ...result, customUrl: 'https://www.repcountapp.com/exercises/calf-press' };
    }
  }
  result = applyCatalogMedia(result);
  if (id === 'builtin_dumbbell_lunge' && result.media?.endsWith('/dumbbell-reverse-lunge.mp4')) {
    if (result.name === 'Afundo com halter') result = { ...result, name: 'Afundo reverso com halteres' };
    if (result.instructions === original?.instructions) {
      result = { ...result, instructions: 'Segure os halteres ao lado do corpo e dê um passo para trás. Flexione os joelhos com o tronco estável e empurre o chão para voltar. Alterne os lados.' };
    }
  }
  return Object.keys(result).every(key => result[key] === exercise[key]) ? exercise : result;
};

const CATALOG_FIELD_CORRECTIONS = {
  builtin_agachamento_livre: {
    instructions: {
      from: 'Posicione a barra com segurança, mantenha o tronco firme e os pés estáveis. Flexione quadris e joelhos de forma controlada e retorne empurrando o chão.',
      to: 'Com ou sem carga, apoie os pés no chão e mantenha o tronco firme. Flexione quadris e joelhos até uma amplitude confortável, mantendo-os alinhados com os pés. Empurre o chão para voltar sem travar os joelhos.',
    },
  },
  builtin_puxada_frontal: {
    muscleGroup: { from: 'Costas e bíceps', to: 'Grande dorsal' },
    secondaryMuscleGroup: { from: undefined, to: 'Bíceps, romboides e deltoide posterior' },
  },
  builtin_remada_baixa: {
    muscleGroup: { from: 'Costas e bíceps', to: 'Grande dorsal e romboides' },
    secondaryMuscleGroup: { from: undefined, to: 'Bíceps e deltoide posterior' },
  },
  builtin_seated_row_pronated: {
    muscleGroup: { from: 'Costas e bíceps', to: 'Grande dorsal e romboides' },
    secondaryMuscleGroup: { from: undefined, to: 'Bíceps e deltoide posterior' },
  },
  builtin_simultaneous_curl: {
    name: { from: 'Rosca simultânea', to: 'Rosca alternada com halteres' },
    description: {
      from: 'Flexão simultânea dos cotovelos com halteres para trabalhar os bíceps.',
      to: 'Flexão alternada dos cotovelos com halteres para treinar cada braço separadamente.',
    },
    instructions: {
      from: 'Segure um halter em cada mão, mantenha os cotovelos próximos ao corpo e flexione os braços juntos sem balançar o tronco. Desça com controle.',
      to: 'Segure um halter em cada mão e mantenha os cotovelos próximos ao corpo. Flexione um braço sem balançar o tronco enquanto o outro permanece estendido. Desça com controle e alterne os lados.',
    },
  },
  builtin_glute_max: {
    name: { from: 'Glúteo máximo', to: 'Coice na polia' },
  },
  builtin_standing_leg_curl: {
    name: { from: 'Flexão em pé', to: 'Flexora em pé' },
  },
  builtin_arnold_press: {
    media: { from: '/exercises/exercisesdb/dumbbell-shoulder-press.mp4', to: null },
    image: { from: '/exercises/exercisesdb/dumbbell-shoulder-press.mp4', to: null },
    poster: { from: '/exercises/exercisesdb/dumbbell-shoulder-press-poster.jpg', to: null },
    mediaType: { from: 'video/mp4', to: null },
  },
  'repdb_front-squat': {
    muscleGroup: { from: 'Glúteo máximo, quadríceps', to: 'Quadríceps e glúteo máximo' },
  },
  'repdb_barbell-reverse-lunge': {
    muscleGroup: { from: 'Glúteo máximo, quadríceps', to: 'Quadríceps e glúteo máximo' },
  },
  'repdb_smith-machine-front-squat': {
    muscleGroup: { from: 'Glúteo máximo, quadríceps', to: 'Quadríceps e glúteo máximo' },
  },
  'repdb_rowing-machine': {
    muscleGroup: { from: 'Grande dorsal, quadríceps', to: 'Quadríceps e glúteo máximo' },
    secondaryMuscleGroup: {
      from: 'Bíceps, eretores da coluna, glúteo máximo, posteriores da coxa, romboides, trapézio',
      to: 'Grande dorsal, bíceps, eretores da coluna, posteriores da coxa, romboides, trapézio',
    },
  },
  'repdb_running': {
    muscleGroup: { from: 'Gastrocnêmio, quadríceps', to: 'Sistema cardiovascular, quadríceps e panturrilhas' },
  },
};

const applyCatalogCorrections = (exercise) => {
  const corrections = CATALOG_FIELD_CORRECTIONS[exercise.id];
  if (!corrections) return exercise;

  let correctedExercise = exercise;
  Object.entries(corrections).forEach(([field, correction]) => {
    if (correctedExercise[field] === correction.from) {
      if (correctedExercise === exercise) correctedExercise = { ...exercise };
      correctedExercise[field] = correction.to;
    }
  });
  return correctedExercise;
};

const seedExercises = (database) => new Promise((resolve, reject) => {
  const transaction = database.transaction(['exercises'], 'readwrite');
  const exerciseStore = transaction.objectStore('exercises');
  const request = exerciseStore.getAll();

  request.onsuccess = () => {
    const existingById = new Map(request.result.map(exercise => [exercise.id, exercise]));
    const existingNames = new Set(request.result.map(exercise => (
      typeof exercise.name === 'string' ? exercise.name.trim().toLocaleLowerCase() : ''
    )));

    const hiddenIds = getHiddenCatalogIds();
    [...DEFAULT_EXERCISES, ...repDbExercises].filter(exercise => !hiddenIds.has(exercise.id)).forEach(exercise => {
      const stored = existingById.get(exercise.id);
      if (stored) {
        let updated = prepareCatalogExercise(applyCatalogCorrections(stored), exercise);
        // Earlier releases associated these three RepDB entries with different movements.
        const previousMedia = {
          'repdb_bicep-curl': '/exercises/exercisesdb/barbell-biceps-curl.mp4',
          'repdb_reverse-grip-lat-pulldown': '/exercises/exercisesdb/lat-pulldown.mp4',
          'repdb_single-arm-tricep-pushdown': '/exercises/exercisesdb/triceps-pushdown.mp4',
        };
        if (updated.source === 'RepDB' && (!updated.media || updated.media === previousMedia[exercise.id])) {
          updated = { ...updated, media: exercise.media, image: exercise.image,
            poster: exercise.poster, mediaType: exercise.mediaType, repCountSlug: exercise.repCountSlug };
        }
        if (updated !== stored) exerciseStore.put(updated);
      } else if (!existingNames.has(exercise.name.trim().toLocaleLowerCase())) {
        exerciseStore.put(prepareCatalogExercise(exercise, exercise));
        existingNames.add(exercise.name.trim().toLocaleLowerCase());
      }
    });
  };
  request.onerror = () => reject(request.error || new Error('Não foi possível carregar os exercícios.'));
  transaction.oncomplete = resolve;
  transaction.onerror = () => reject(transaction.error || new Error('Não foi possível importar os exercícios.'));
  transaction.onabort = () => reject(transaction.error || new Error('A importação dos exercícios foi cancelada.'));
});

const updateSavedExerciseMuscles = database => new Promise((resolve, reject) => {
  const transaction = database.transaction(['exercises', 'routines', 'workouts'], 'readwrite');
  const request = transaction.objectStore('exercises').getAll();
  request.onsuccess = () => {
    const lookup = createMuscleLookup(request.result);
    ['routines', 'workouts'].forEach(storeName => {
      const store = transaction.objectStore(storeName);
      const records = store.getAll();
      records.onsuccess = () => records.result.forEach(record => {
        if (!Array.isArray(record.exercises)) return;
        const exercises = record.exercises.map(exercise =>
          fillSnapshotMuscles(removeLegacyExerciseMedia(exercise), lookup));
        if (exercises.some((exercise, index) => exercise !== record.exercises[index])) {
          store.put({ ...record, exercises });
        }
      });
    });
  };
  transaction.oncomplete = resolve;
  transaction.onerror = () => reject(transaction.error || new Error('Não foi possível atualizar os grupos musculares.'));
  transaction.onabort = () => reject(transaction.error || new Error('A atualização dos grupos musculares foi cancelada.'));
});

let db = null;
let dbPromise = null;

export const initDB = () => {
  if (db) return Promise.resolve(db);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      dbPromise = null;
      reject(new Error('IndexedDB não está disponível neste navegador.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Não foi possível abrir o banco de dados.'));
    };

    request.onsuccess = async () => {
      db = request.result;
      db.onversionchange = () => {
        db.close();
        db = null;
        dbPromise = null;
      };
      try {
        await seedExercises(db);
        await updateSavedExerciseMuscles(db);
        resolve(db);
      } catch (error) {
        db.close();
        db = null;
        dbPromise = null;
        reject(error);
      }
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      if (!database.objectStoreNames.contains('workouts')) {
        const workoutStore = database.createObjectStore('workouts', { keyPath: 'id' });
        workoutStore.createIndex('date', 'date', { unique: false });
      }

      if (!database.objectStoreNames.contains('routines')) {
        const routineStore = database.createObjectStore('routines', { keyPath: 'id' });
        routineStore.createIndex('folderId', 'folderId', { unique: false });
      }

      if (!database.objectStoreNames.contains('exercises')) {
        database.createObjectStore('exercises', { keyPath: 'id' });
      }

      if (!database.objectStoreNames.contains('folders')) {
        database.createObjectStore('folders', { keyPath: 'id' });
      }

      if (!database.objectStoreNames.contains('measurements')) {
        const measurementStore = database.createObjectStore('measurements', { keyPath: 'id' });
        measurementStore.createIndex('date', 'date', { unique: false });
      }

      if (!database.objectStoreNames.contains('userProfile')) {
        database.createObjectStore('userProfile', { keyPath: 'id' });
      }

      const exerciseStore = event.target.transaction.objectStore('exercises');
      const existingExercises = exerciseStore.getAll();
      existingExercises.onsuccess = () => {
        const existingNames = new Set(
          existingExercises.result.map(exercise => (
            typeof exercise.name === 'string' ? exercise.name.trim().toLocaleLowerCase() : ''
          ))
        );
        DEFAULT_EXERCISES
          .filter(exercise => !getHiddenCatalogIds().has(exercise.id) && !existingNames.has(exercise.name.toLocaleLowerCase()))
          .forEach(exercise => exerciseStore.put(exercise));
      };
    };
  });

  return dbPromise;
};

const getDatabase = () => {
  if (!db) {
    throw new Error('O banco de dados ainda não foi inicializado.');
  }
  return db;
};

const transactionResult = (transaction, getResult) => new Promise((resolve, reject) => {
  transaction.oncomplete = () => resolve(getResult());
  transaction.onerror = () => reject(transaction.error || new Error('Falha na transação do banco de dados.'));
  transaction.onabort = () => reject(transaction.error || new Error('A transação do banco de dados foi cancelada.'));
});

const runRequest = (storeName, mode, requestFactory) => new Promise((resolve, reject) => {
  let request;
  let result;

  try {
    const transaction = getDatabase().transaction([storeName], mode);
    request = requestFactory(transaction.objectStore(storeName));
    request.onsuccess = () => {
      result = request.result;
    };
    request.onerror = () => reject(request.error || new Error('Falha ao acessar o banco de dados.'));
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error || new Error('Falha na transação do banco de dados.'));
    transaction.onabort = () => reject(transaction.error || new Error('A transação do banco de dados foi cancelada.'));
  } catch (error) {
    reject(error);
  }
});

export const addItem = (storeName, item) =>
  runRequest(storeName, 'readwrite', store => store.add(item));

export const getItem = (storeName, id) =>
  runRequest(storeName, 'readonly', store => store.get(id));

export const getAllItems = (storeName) =>
  runRequest(storeName, 'readonly', store => store.getAll());

export const updateItem = (storeName, item) =>
  runRequest(storeName, 'readwrite', store => store.put(item));

export const deleteItem = (storeName, id) =>
  runRequest(storeName, 'readwrite', store => store.delete(id));

export const exportAllData = async () => {
  const data = {};
  await Promise.all(STORE_NAMES.map(async (storeName) => {
    data[storeName] = await getAllItems(storeName);
  }));
  return data;
};

export const importAllData = async (data) => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('O arquivo de backup não contém um objeto válido.');
  }

  const storesToImport = STORE_NAMES.filter(storeName =>
    Object.prototype.hasOwnProperty.call(data, storeName)
  );

  if (storesToImport.length === 0) {
    throw new Error('O arquivo não contém dados reconhecidos do Dreamer.');
  }

  storesToImport.forEach((storeName) => {
    if (!Array.isArray(data[storeName])) {
      throw new Error(`A lista "${storeName}" do backup é inválida.`);
    }
    data[storeName].forEach((item) => {
      if (!item || typeof item !== 'object' || item.id === undefined || item.id === null) {
        throw new Error(`Há um registro inválido na lista "${storeName}".`);
      }
    });
  });

  const transaction = getDatabase().transaction(storesToImport, 'readwrite');
  storesToImport.forEach((storeName) => {
    const store = transaction.objectStore(storeName);
    data[storeName].forEach(item => store.put(item));
  });
  await transactionResult(transaction, () => undefined);
  if (data.exercises) {
    const hidden = getHiddenCatalogIds();
    data.exercises.forEach(exercise => hidden.delete(exercise.id));
    localStorage.setItem(HIDDEN_CATALOG_KEY, JSON.stringify([...hidden]));
  }
  await seedExercises(getDatabase());
  await updateSavedExerciseMuscles(getDatabase());
};

export const clearAllData = async () => {
  const transaction = getDatabase().transaction(STORE_NAMES, 'readwrite');
  STORE_NAMES.forEach(storeName => transaction.objectStore(storeName).clear());
  await transactionResult(transaction, () => undefined);
};

// Clear selected categories in one IndexedDB transaction. Catalog entries stay
// intact unless explicitly selected, and are not seeded again on restart.
export const clearSelectedData = async (selection) => {
  const stores = new Set();
  if (selection.workouts) stores.add('workouts');
  if (selection.routines) { stores.add('routines'); stores.add('folders'); }
  if (selection.measurements) stores.add('measurements');
  if (selection.profile) stores.add('userProfile');
  if (selection.customExercises || selection.catalogExercises) stores.add('exercises');
  if (!stores.size) return;
  const transaction = getDatabase().transaction([...stores], 'readwrite');
  const hidden = getHiddenCatalogIds();
  if (stores.has('exercises')) {
    const store = transaction.objectStore('exercises');
    const request = store.getAll();
    request.onsuccess = () => request.result.forEach(exercise => {
      if (isCatalogExercise(exercise) ? selection.catalogExercises : selection.customExercises) {
        store.delete(exercise.id);
        if (isCatalogExercise(exercise)) hidden.add(exercise.id);
      }
    });
  }
  [...stores].filter(name => name !== 'exercises').forEach(name => transaction.objectStore(name).clear());
  await transactionResult(transaction, () => undefined);
  if (selection.catalogExercises) localStorage.setItem(HIDDEN_CATALOG_KEY, JSON.stringify([...hidden]));
};
