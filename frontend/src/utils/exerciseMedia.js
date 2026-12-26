export const getExercisePoster = (exercise) => {
  if (exercise?.poster) return exercise.poster;
  if (exercise?.sourceId && exercise?.mediaType === 'image/webp') {
    return `/exercises/exercisesdb/${exercise.sourceId}-poster.webp`;
  }
  const media = exercise?.media || exercise?.image;
  const videoAsset = media?.match(/^\/exercises\/exercisesdb\/([^/?]+)\.mp4$/i);
  if (exercise?.mediaType?.startsWith('video/') && videoAsset) {
    return `/exercises/exercisesdb/${videoAsset[1]}-poster.jpg`;
  }
  return null;
};

export const createMediaPoster = (file) => {
  const isVideo = file.type.startsWith('video/');
  const needsPoster = isVideo || file.type === 'image/gif' || file.type === 'image/webp';
  if (!needsPoster) return Promise.resolve(null);

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const media = isVideo ? document.createElement('video') : new Image();

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      media.onload = null;
      media.onloadeddata = null;
      media.onerror = null;
    };

    const handleLoaded = () => {
      try {
        const sourceWidth = media.videoWidth || media.naturalWidth;
        const sourceHeight = media.videoHeight || media.naturalHeight;
        if (!sourceWidth || !sourceHeight) throw new Error('A mídia não contém um quadro válido.');

        const width = Math.min(640, sourceWidth);
        const height = Math.round(width * sourceHeight / sourceWidth);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Não foi possível preparar a miniatura da mídia.');
        context.drawImage(media, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch (error) {
        reject(error);
      } finally {
        cleanup();
      }
    };

    media.onerror = () => {
      cleanup();
      reject(new Error('Não foi possível decodificar a mídia para gerar sua miniatura.'));
    };
    if (isVideo) {
      media.muted = true;
      media.playsInline = true;
      media.preload = 'auto';
      media.onloadeddata = handleLoaded;
    } else {
      media.onload = handleLoaded;
    }
    media.src = objectUrl;
  });
};
