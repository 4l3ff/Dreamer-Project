import mediaManifest from '../exerciseMediaManifest.json';

// Catalog assets may change between releases. Keep uploaded media intact while
// refreshing bundled paths in both existing and newly created entries.
export const applyCatalogMedia = exercise => {
  if (!exercise || typeof exercise !== 'object') return exercise;
  const id = exercise.exerciseId || exercise.id;
  const media = mediaManifest[id];
  if (!media) return exercise;
  const current = exercise.media || exercise.image;
  if (current && (typeof current !== 'string' || !current.startsWith('/exercises/exercisesdb/'))) return exercise;

  const captions = {
    builtin_simultaneous_curl: media.media.includes('band-biceps-curl')
      ? 'Demonstração da variação com faixa elástica' : null,
    builtin_triceps_kickback: media.media.includes('tricep-kickback')
      ? 'Demonstração unilateral do movimento' : null,
    builtin_skullcrusher: media.media.includes('overhead-triceps-extension')
      ? 'Demonstração da extensão acima da cabeça' : null,
  };
  const next = { ...exercise, ...media };
  if (Object.prototype.hasOwnProperty.call(captions, id)) next.mediaCaption = captions[id];
  if (id === 'builtin_diagonal_shoulder_raise') {
    next.customUrl = 'https://www.repcountapp.com/pt-br/exercises/dumbbell-lateral-raise';
  }
  return Object.keys(next).every(key => next[key] === exercise[key]) ? exercise : next;
};
