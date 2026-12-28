import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { ArrowLeft, Dumbbell, ExternalLink } from 'lucide-react';
import { Button } from '../components/ui/button';
import { getItem } from '../utils/db';
import { getExercisePoster } from '../utils/exerciseMedia';
import { getExerciseReferenceUrl } from '../utils/repCountUrl';
import { getExerciseSetup } from '../utils/exerciseGuidance';

const ExerciseDetails = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { exercises, activeWorkout } = useApp();
  const [exercise, setExercise] = useState(location.state?.exercise || null);

  useEffect(() => {
    const foundExercise = exercises.find(item => item.id === id);
    if (foundExercise) {
      setExercise(foundExercise);
      return undefined;
    }

    let cancelled = false;
    const loadExercise = async () => {
      try {
        const storedExercise = await getItem('exercises', id);
        if (!cancelled && storedExercise) setExercise(storedExercise);
      } catch (error) {
        console.error('Error loading exercise:', error);
      }
    };
    loadExercise();
    return () => {
      cancelled = true;
    };
  }, [exercises, id]);

  const media = exercise?.media || exercise?.image;
  const isVideo = exercise?.mediaType?.startsWith('video/');
  const poster = getExercisePoster(exercise);
  const referenceUrl = getExerciseReferenceUrl(exercise);

  return (
    <div className={`min-h-screen bg-[#090a0e] text-white ${activeWorkout ? 'pb-28' : 'pb-8'}`}>
      <header className="sticky top-0 z-10 border-b border-white/5 bg-[#090a0e]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3">
          <Button onClick={() => navigate(-1)} variant="ghost" size="icon" aria-label="Voltar" className="rounded-xl text-gray-300">
            <ArrowLeft size={21} />
          </Button>
          <h1 className="min-w-0 flex-1 truncate font-semibold">Detalhes do exercício</h1>
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-4 px-4 pt-4">
        {!exercise ? (
          <div className="rounded-2xl border border-white/[0.07] bg-[#151820] p-6 text-center">
            <Dumbbell size={28} className="mx-auto mb-3 text-gray-500" />
            <p className="text-gray-300">Exercício não encontrado</p>
          </div>
        ) : (
          <>
            <div className="overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#191d27] to-[#111319]">
              {media ? (
                isVideo ? (
                  <video
                    src={media}
                    poster={poster || undefined}
                    autoPlay
                    loop
                    muted
                    playsInline
                    controls={false}
                    preload="auto"
                    aria-label={`Demonstração de ${exercise.name}`}
                    className="max-h-[26rem] w-full bg-black object-contain"
                  />
                ) : (
                  <picture>
                    {poster && <source media="(prefers-reduced-motion: reduce)" srcSet={poster} />}
                    <img src={media} alt={`Demonstração de ${exercise.name}`} className="max-h-[26rem] w-full bg-black/30 object-contain" />
                  </picture>
                )
              ) : (
                <div className="flex h-40 flex-col items-center justify-center gap-2 bg-white/[0.025] text-gray-500">
                  <Dumbbell size={26} />
                  <span className="text-xs">Demonstração ainda não disponível</span>
                </div>
              )}
              <div className="p-5">
                <h2 className="text-2xl font-bold tracking-tight">{exercise.name}</h2>
                {exercise.mediaCaption && <p className="mt-1 text-xs text-gray-400">{exercise.mediaCaption}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {exercise.muscleGroup && (
                    <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
                      Principal: {exercise.muscleGroup}
                    </span>
                  )}
                  {exercise.secondaryMuscleGroup && (
                    <span className="rounded-full bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
                      Secundário: {exercise.secondaryMuscleGroup}
                    </span>
                  )}
                  {exercise.equipment && (
                    <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs font-medium text-gray-300">{exercise.equipment}</span>
                  )}
                </div>
              </div>
            </div>

            <section className="rounded-2xl border border-white/[0.06] bg-[#14171e] p-4">
              <h3 className="mb-2 text-sm font-semibold text-gray-300">Como preparar</h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-gray-400">{getExerciseSetup(exercise)}</p>
            </section>

            {exercise.instructions && (
              <section className="rounded-2xl border border-white/[0.06] bg-[#14171e] p-4">
                <h3 className="mb-2 text-sm font-semibold text-gray-300">Como fazer</h3>
                <p className="whitespace-pre-line text-sm leading-relaxed text-gray-400">{exercise.instructions}</p>
              </section>
            )}

            {referenceUrl && <div className="flex justify-end">
              <a
                href={referenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-gray-500 transition hover:text-blue-300"
                aria-label={exercise.referenceLabel || `Abrir referência do exercício ${exercise.name}`}
              >
                {exercise.referenceLabel || 'Abrir referência do exercício'}
                <ExternalLink size={13} />
              </a>
            </div>}
          </>
        )}
      </main>
    </div>
  );
};

export default ExerciseDetails;
