import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { ArrowLeft, Plus, Check, Play, Pause, Trash2, Save, Clock3, Dumbbell, ChevronRight, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { addItem } from '../utils/db';
import { calculateCalories, calculateVolume } from '../utils/calculations';
import { toast } from 'sonner';
import RestDurationDialog from '../components/RestDurationDialog';
import ExerciseOptionsMenu from '../components/ExerciseOptionsMenu';
import WorkoutStatusDot from '../components/WorkoutStatusDot';
import { getPrimaryMuscleGroups } from '../utils/primaryMuscles';
import ExerciseReorderDialog from '../components/ExerciseReorderDialog';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getExercisePoster } from '../utils/exerciseMedia';
import VideoThumbnail from '../components/VideoThumbnail';
import { REST_NOTIFICATION_ID } from '../utils/restNotifications';
import { buildRecordBenchmarks, findWorkoutRecords, exerciseRecordKey, RECORD_LABELS } from '../utils/workoutRecords';
import RecordBadges from '../components/RecordBadges';

const ActiveWorkout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { userProfile, refreshData, activeWorkout, setActiveWorkout, workouts } = useApp();
  const { routine } = location.state || {};
  const shouldResume = location.state?.resume || (!routine && !activeWorkout?.routineId);
  const savedWorkout = activeWorkout && (
    routine ? activeWorkout.routineId === routine.id : shouldResume
  ) ? activeWorkout : null;

  const [workoutName, setWorkoutName] = useState(
    () => savedWorkout?.name || routine?.name || 'Treino Rápido'
  );
  const [exercises, setExercises] = useState(() => {
    const initialExercises = savedWorkout?.exercises || routine?.exercises || [];
    return initialExercises.map(exercise => {
      const sourceSets = Array.isArray(exercise.sets) ? exercise.sets : [];
      const defaultWeight = exercise.defaultWeight ?? sourceSets[0]?.weight ?? '';
      const defaultReps = exercise.defaultReps ?? sourceSets[0]?.reps ?? '';
      return {
        ...exercise,
        defaultWeight,
        defaultReps,
        sets: sourceSets.map(set => savedWorkout
          ? { ...set }
          : { ...set, weight: '', reps: '', completed: false }),
      };
    });
  });
  const [startTime] = useState(() => (
    savedWorkout?.startTime ? new Date(savedWorkout.startTime) : new Date()
  ));
  const [workoutId] = useState(() => savedWorkout?.id || `active_${Date.now()}`);
  const [routineId] = useState(() => savedWorkout?.routineId || routine?.id || null);
  const [routineSupersets, setRoutineSupersets] = useState(() => savedWorkout?.supersets || routine?.supersets || []);
  const [restEndsAt, setRestEndsAt] = useState(() => savedWorkout?.restEndsAt || null);
  const [restTimer, setRestTimer] = useState(() => {
    if (savedWorkout?.isResting && savedWorkout.restEndsAt) {
      return Math.max(0, Math.ceil((savedWorkout.restEndsAt - Date.now()) / 1000));
    }
    return savedWorkout?.restTimer || 0;
  });
  const [isResting, setIsResting] = useState(() => (
    Boolean(savedWorkout?.isResting && savedWorkout.restEndsAt > Date.now())
  ));
  const [elapsedSeconds, setElapsedSeconds] = useState(() => (
    Math.max(0, Math.floor((Date.now() - new Date(savedWorkout?.startTime || Date.now()).getTime()) / 1000))
  ));
  const [editingRestIndex, setEditingRestIndex] = useState(null);
  const [restTimeInput, setRestTimeInput] = useState('');
  const [showReorderDialog, setShowReorderDialog] = useState(false);
  const timerRef = useRef(null);
  const audioRef = useRef(null);
  const benchmarks = useMemo(() => buildRecordBenchmarks(workouts), [workouts]);
  const records = useMemo(() => findWorkoutRecords(exercises, benchmarks), [exercises, benchmarks]);
  const recordKey = record => `${record.exerciseKey || 'workout'}:${record.type}:${record.load ?? ''}`;
  const announcedRecords = useRef(new Set(records.map(recordKey)));

  useEffect(() => {
    const newRecords = records.filter(record => !announcedRecords.current.has(recordKey(record)));
    if (!newRecords.length) return;
    newRecords.forEach(record => announcedRecords.current.add(recordKey(record)));
    toast.success('Recorde pessoal alcançado!', {
      description: newRecords.map(record => `${RECORD_LABELS[record.type]} · ${record.exerciseName || 'Treino'}`).join(' • '),
      duration: 4500,
    });
  }, [records]);

  useEffect(() => {
    setActiveWorkout({
      id: workoutId,
      name: workoutName,
      exercises: exercises.map(exercise => ({
        ...exercise,
        sets: exercise.sets.map(set => ({ ...set })),
      })),
      startTime: startTime.toISOString(),
      routineId,
      supersets: routineSupersets,
      restTimer,
      restEndsAt,
      isResting,
    });
  }, [workoutId, workoutName, exercises, startTime, routineId, routineSupersets, restTimer, restEndsAt, isResting, setActiveWorkout]);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startTime.getTime()) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  useEffect(() => {
    // Beep sound for rest timer
    audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBjeL0fPTgjMGHm7A7+OZSA0PVK3n77BdGAg+ltryxnMrBSN0xPDgl0IKE1+16+qnVRQLR6Df8r5rIAU2iszyxnYsBiFs0O/mnEkODlOn6O+yXxkIPZPZ88h1LAYgc8Tv4pdBCRNdtOrrp1UUC0eg4PKnVRQLR6Dg8r1sIQU3i9Hy0oQ0Bh1tv+7glkAJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3gl0AJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3glkAJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3glkAJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3glkAJE1+06uunVRQLR6Df8r5rIAU2iszy0oM0Bh1tv+3glkAJE1+06uunVRQLR6Df8r5rIAU2iczy');
    audioRef.current.loop = false;

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isResting || !restEndsAt) return undefined;
    const updateRestTimer = () => {
      const remainingSeconds = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
      setRestTimer(remainingSeconds);
      if (remainingSeconds > 0) return;
      setIsResting(false);
      if (
        audioRef.current
        && userProfile?.preferences?.notificationsSoundEnabled !== false
        && (!Capacitor.isNativePlatform() || !userProfile?.preferences?.notificationsEnabled)
      ) {
        audioRef.current.play().catch(error => console.log('Audio play failed:', error));
      }
      if (
        userProfile?.preferences?.notificationsEnabled
        && !Capacitor.isNativePlatform()
        && typeof Notification !== 'undefined'
        && Notification.permission === 'granted'
      ) {
        const notificationOptions = {
          body: 'Pronto para a próxima série.',
          icon: '/logo192.png',
        };
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.ready
            .then(registration => registration.showNotification('Descanso finalizado', notificationOptions))
            .catch(error => {
              console.error('Não foi possível exibir a notificação de descanso:', error);
            });
        } else {
          new Notification('Descanso finalizado', notificationOptions);
        }
      }
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      toast.success('Tempo de descanso finalizado!');
    };

    updateRestTimer();
    if (restEndsAt > Date.now()) timerRef.current = setInterval(updateRestTimer, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [
    isResting,
    restEndsAt,
    userProfile?.preferences?.notificationsEnabled,
    userProfile?.preferences?.notificationsSoundEnabled,
  ]);

  const addExercise = () => {
    navigate('/exercicios', { state: { fromWorkout: true } });
  };

  const openExerciseDetails = (exercise) => {
    const exerciseId = exercise.exerciseId || exercise.id;
    navigate(`/exercicios/${encodeURIComponent(exerciseId)}`, { state: { exercise } });
  };

  const openRestEditor = (exerciseIndex) => {
    setEditingRestIndex(exerciseIndex);
    const currentTime = Number(exercises[exerciseIndex].restTime ?? 0);
    setRestTimeInput(String(Math.max(0, Math.min(300, Math.round(currentTime / 5) * 5))));
  };

  const saveRestTime = () => {
    const seconds = Number.parseInt(restTimeInput, 10);
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 300 || seconds % 5 !== 0) {
      toast.error('Escolha um descanso entre 0 e 5 minutos, em intervalos de 5 segundos');
      return;
    }
    setExercises(currentExercises => currentExercises.map((exercise, index) => (
      index === editingRestIndex ? { ...exercise, restTime: seconds } : exercise
    )));
    setEditingRestIndex(null);
  };

  const removeFromSuperset = (exerciseIndex) => {
    const exercise = exercises[exerciseIndex];
    const superset = routineSupersets.find(item => item.id === exercise.supersetId);
    if (!superset) return;
    const remainingIds = (superset.exerciseIds || []).filter(idValue => idValue !== exercise.id);
    const clearMemberIds = remainingIds.length <= 1 ? superset.exerciseIds : [exercise.id];
    setRoutineSupersets(remainingIds.length <= 1
      ? routineSupersets.filter(item => item.id !== superset.id)
      : routineSupersets.map(item => item.id === superset.id ? { ...item, exerciseIds: remainingIds } : item));
    setExercises(current => current.map(item => (
      clearMemberIds.includes(item.id) ? { ...item, supersetId: null } : item
    )));
    toast.success('Exercício removido do superset');
  };

  const removeWorkoutExercise = (exerciseIndex) => {
    const exercise = exercises[exerciseIndex];
    const superset = routineSupersets.find(item => item.id === exercise.supersetId);
    const remainingIds = (superset?.exerciseIds || []).filter(idValue => idValue !== exercise.id);
    const clearMemberIds = remainingIds.length <= 1 ? (superset?.exerciseIds || []) : [exercise.id];
    if (superset) {
      setRoutineSupersets(remainingIds.length <= 1
        ? routineSupersets.filter(item => item.id !== superset.id)
        : routineSupersets.map(item => item.id === superset.id ? { ...item, exerciseIds: remainingIds } : item));
    }
    setExercises(current => current
      .filter(item => item.id !== exercise.id)
      .map(item => clearMemberIds.includes(item.id) ? { ...item, supersetId: null } : item));
  };

  const replaceWorkoutExercise = (exerciseIndex) => {
    navigate('/exercicios', {
      state: {
        fromWorkout: true,
        replaceExerciseId: exercises[exerciseIndex].id,
      },
    });
  };

  const addSet = (exerciseIndex) => {
    setExercises(currentExercises => currentExercises.map((exercise, index) => {
      if (index !== exerciseIndex) return exercise;
      const sets = exercise.sets || [];
      return {
        ...exercise,
        sets: [...sets, {
          weight: '',
          reps: '',
          completed: false,
        }],
      };
    }));
  };

  const updateSet = (exerciseIndex, setIndex, field, value) => {
    setExercises(currentExercises => currentExercises.map((exercise, index) => (
      index === exerciseIndex
        ? {
          ...exercise,
          sets: exercise.sets.map((set, currentSetIndex) => (
            currentSetIndex === setIndex ? { ...set, [field]: value } : set
          )),
        }
        : exercise
    )));
  };

  const toggleSetComplete = (exerciseIndex, setIndex) => {
    const currentSet = exercises[exerciseIndex].sets[setIndex];
    const completed = !currentSet.completed;
    setExercises(currentExercises => currentExercises.map((exercise, index) => (
      index === exerciseIndex
        ? {
          ...exercise,
          sets: exercise.sets.map((set, currentSetIndex) => (
            currentSetIndex === setIndex
              ? {
                ...set,
                weight: completed && (set.weight === '' || set.weight === null || set.weight === undefined)
                  ? exercise.defaultWeight
                  : set.weight,
                reps: completed && (set.reps === '' || set.reps === null || set.reps === undefined)
                  ? exercise.defaultReps
                  : set.reps,
                completed,
              }
              : set
          )),
        }
        : exercise
    )));

    // Start rest timer if set is completed
    if (completed && exercises[exerciseIndex].restTime > 0) {
      const restSeconds = exercises[exerciseIndex].restTime;
      setRestTimer(restSeconds);
      setRestEndsAt(Date.now() + restSeconds * 1000);
      setIsResting(true);
    }
  };

  const pauseRestTimer = () => {
    if (restEndsAt) setRestTimer(Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000)));
    setIsResting(false);
    setRestEndsAt(null);
    if (timerRef.current) clearInterval(timerRef.current);
    cancelRestNotification();
  };

  const resumeRestTimer = () => {
    if (restTimer > 0) {
      setRestEndsAt(Date.now() + restTimer * 1000);
      setIsResting(true);
    }
  };

  const cancelRestTimer = () => {
    setIsResting(false);
    setRestEndsAt(null);
    setRestTimer(0);
    if (timerRef.current) clearInterval(timerRef.current);
    cancelRestNotification();
  };

  const cancelRestNotification = async () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await LocalNotifications.cancel({ notifications: [{ id: REST_NOTIFICATION_ID }] });
    } catch (error) {
      console.error('Não foi possível cancelar a notificação de descanso:', error);
      toast.error('Não foi possível cancelar a notificação de descanso');
    }
  };

  const finishWorkout = async () => {
    if (!workoutName.trim()) {
      toast.error('Digite um nome para o treino');
      return;
    }

    const completedExercises = exercises
      .map(exercise => ({
        name: exercise.name,
          exerciseId: exercise.exerciseId || exercise.id,
          muscleGroup: exercise.muscleGroup || '',
          secondaryMuscleGroup: exercise.secondaryMuscleGroup || '',
        sets: (exercise.sets || []).filter(set => set.completed),
      }))
      .filter(exercise => exercise.sets.length > 0);

    if (completedExercises.length === 0) {
      toast.error('Conclua pelo menos uma série antes de finalizar');
      return;
    }

    const endTime = new Date();
    const duration = Math.max(1, Math.round((endTime - startTime) / 60000));
    const volume = calculateVolume(exercises);
    const calories = calculateCalories(volume, duration, userProfile?.weight || 70);

    const workout = {
      id: `workout_${Date.now()}`,
      name: workoutName,
      date: startTime.toISOString(),
      duration,
      volume,
      calories,
      exerciseCount: completedExercises.length,
      exercises: completedExercises,
      records,
      completedAt: endTime.toISOString(),
    };

    try {
      await addItem('workouts', workout);
      await cancelRestNotification();
      await refreshData();
      setActiveWorkout(null);
      toast.success('Treino finalizado!');
      navigate('/');
    } catch (error) {
      console.error('Error saving workout:', error);
      toast.error('Erro ao salvar treino');
    }
  };

  const discardWorkout = async () => {
    if (window.confirm('Tem certeza que deseja descartar este treino?')) {
      await cancelRestNotification();
      setActiveWorkout(null);
      navigate('/treino');
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const completedSetCount = exercises.reduce(
    (count, exercise) => count + (exercise.sets || []).filter(set => set.completed).length,
    0
  );
  const totalSetCount = exercises.reduce(
    (count, exercise) => count + (exercise.sets || []).length,
    0
  );
  const muscleGroups = Array.from(new Set(exercises.flatMap(getPrimaryMuscleGroups)));
  const volume = calculateVolume(exercises);

  const formatElapsed = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return hours > 0
      ? `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#090a0e] text-white pb-8">
      <header className="sticky top-0 z-20 border-b border-white/5 bg-[#090a0e]/95 backdrop-blur-xl">
        <div className="max-w-md mx-auto px-4 pt-3 pb-3">
          <div className="flex items-center gap-2">
            <Button
              onClick={() => navigate('/treino')}
              variant="ghost"
              size="icon"
              className="shrink-0 rounded-xl text-gray-300"
              aria-label="Minimizar treino"
              data-testid="back-button"
            >
              <ArrowLeft size={21} />
            </Button>
            <input
              type="text"
              value={workoutName}
              onChange={(e) => setWorkoutName(e.target.value)}
              aria-label="Nome do treino"
              className="min-w-0 flex-1 bg-transparent px-1 text-lg font-bold focus:outline-none"
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            />
            <span className="flex h-8 w-8 shrink-0 items-center justify-center" title="Treino em andamento" aria-label="Treino em andamento">
              <WorkoutStatusDot />
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#181b24] to-[#111319] px-2 py-3">
            <div className="px-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Duração</p>
              <p className="mt-1 font-mono text-base font-bold tabular-nums">{formatElapsed(elapsedSeconds)}</p>
            </div>
            <div className="px-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Volume</p>
              <p className="mt-1 text-base font-bold tabular-nums">{volume.toLocaleString('pt-BR')} <span className="text-xs text-gray-400">kg</span></p>
            </div>
            <div className="px-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Séries</p>
              <p className="mt-1 text-base font-bold tabular-nums">{completedSetCount}<span className="text-gray-500">/{totalSetCount}</span></p>
            </div>
          </div>

          <div className="mt-2 flex min-h-6 items-center gap-2 overflow-hidden">
            <Dumbbell size={13} className="shrink-0 text-blue-400" />
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-gray-500">Músculos</span>
            {muscleGroups.length > 0 ? (
              <div className="flex min-w-0 gap-1.5 overflow-x-auto">
                {muscleGroups.map(group => (
                  <span key={group} className="shrink-0 rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium text-blue-300">
                    {group}
                  </span>
                ))}
              </div>
            ) : (
              <span className="truncate text-xs text-gray-600">Adicione exercícios</span>
            )}
          </div>

          {(isResting || (!isResting && restTimer > 0)) && (
            <div className={`mt-3 flex items-center justify-between rounded-xl border px-3 py-2 ${
              isResting ? 'border-blue-500/30 bg-blue-500/10' : 'border-white/10 bg-white/[0.04]'
            }`}>
              <div className="flex items-center gap-2.5">
                <Clock3 size={17} className={isResting ? 'text-blue-400' : 'text-gray-400'} />
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-gray-500">{isResting ? 'Descanso' : 'Pausado'}</p>
                  <p className="font-mono text-lg font-bold tabular-nums">{formatTime(restTimer)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
              <Button
                onClick={isResting ? pauseRestTimer : resumeRestTimer}
                size="sm"
                className="h-8 rounded-lg bg-blue-500 px-3 text-white hover:bg-blue-600"
              >
                {isResting ? <Pause size={15} /> : <Play size={15} />}
                {isResting ? 'Pausar' : 'Retomar'}
              </Button>
              <Button type="button" variant="ghost" size="icon" onClick={cancelRestTimer}
                aria-label="Cancelar descanso" title="Cancelar descanso" className="h-8 w-8 text-gray-400 hover:text-red-300">
                <X size={17} />
              </Button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-md mx-auto space-y-3 px-4 pt-4">
        {exercises.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 bg-gradient-to-br from-[#171b25] to-[#111319] px-6 py-10 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
              <Dumbbell size={26} />
            </div>
            <h2 className="font-semibold">Seu treino começa aqui</h2>
            <p className="mt-1 text-sm text-gray-500">Adicione o primeiro exercício para registrar suas séries.</p>
            <Button
              onClick={addExercise}
              className="mt-5 h-10 rounded-xl bg-blue-500 px-4 hover:bg-blue-600"
              data-testid="add-exercise-button"
            >
              <Plus size={17} />
              Adicionar exercício
            </Button>
          </div>
        ) : (
          <>
            {exercises.map((exercise, exIndex) => {
              const superset = routineSupersets.find(item => item.id === exercise.supersetId);
              const supersetColor = superset?.color || '#8b5cf6';
              const media = exercise.media || exercise.image;
              const isVideo = exercise.mediaType?.startsWith('video/');
              const poster = getExercisePoster(exercise);
              const image = poster || (isVideo ? null : media);

              return (
                <section
                  key={exercise.id || exIndex}
                  style={superset ? { borderLeft: `3px solid ${supersetColor}` } : undefined}
                  className="overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#171a21] to-[#111318] shadow-[0_10px_30px_rgba(0,0,0,0.18)]"
                >
                  <div className="flex items-center gap-3 px-3.5 py-3.5">
                    {image ? (
                      <img src={image} alt="" className="h-12 w-12 shrink-0 rounded-xl bg-black/40 object-cover" />
                    ) : isVideo ? (
                      <VideoThumbnail src={media} className="h-12 w-12 shrink-0 rounded-xl" />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 text-blue-300">
                        {exercise.mediaType?.startsWith('video/') ? <Play size={19} /> : <Dumbbell size={21} />}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => openExerciseDetails(exercise)}
                        className="flex max-w-full items-center gap-1 text-left font-semibold leading-tight text-white hover:text-blue-300"
                      >
                        <span className="truncate">{exercise.name}</span>
                        <ChevronRight size={15} className="shrink-0 text-gray-500" />
                      </button>
                      {superset && (
                        <span
                          className="mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: `${supersetColor}22`, color: supersetColor }}
                        >
                          Superset
                        </span>
                      )}
                      <RecordBadges records={records.filter(record => record.exerciseKey === exerciseRecordKey(exercise))} />
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => openRestEditor(exIndex)}
                        aria-label={`Alterar descanso de ${exercise.name}`}
                        className="mt-1 h-7 gap-1 rounded-md px-1.5 text-[11px] font-normal text-gray-500 hover:bg-white/[0.04] hover:text-gray-300"
                      >
                        <Clock3 size={12} className="text-gray-500" />
                        <span>Descanso</span>
                        <span className="font-mono tabular-nums text-gray-400">{formatTime(exercise.restTime ?? 0)}</span>
                      </Button>
                    </div>
                    <ExerciseOptionsMenu
                      onReorder={() => setShowReorderDialog(true)}
                      onReplace={() => replaceWorkoutExercise(exIndex)}
                      onRemoveFromSuperset={() => removeFromSuperset(exIndex)}
                      onRemove={() => removeWorkoutExercise(exIndex)}
                      hasSuperset={Boolean(superset)}
                    />
                  </div>

                  <div className="px-3.5 pb-3.5">
                    <div className="grid grid-cols-[34px_minmax(0,1fr)_minmax(0,1fr)_42px] items-center gap-2 px-1 pb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                      <span>Série</span>
                      <span className="text-center">KG</span>
                      <span className="text-center">Reps</span>
                      <span className="text-center">OK</span>
                    </div>

                    <div className="space-y-1.5">
                      {(exercise.sets || []).map((set, setIndex) => (
                        <div
                          key={setIndex}
                          className={`grid grid-cols-[34px_minmax(0,1fr)_minmax(0,1fr)_42px] items-center gap-2 rounded-xl px-1.5 py-1 ${
                            set.completed ? 'bg-green-500/[0.07]' : 'bg-white/[0.025]'
                          }`}
                        >
                          <span className={`text-center text-sm font-semibold ${set.completed ? 'text-green-400' : 'text-gray-500'}`}>
                            {String(setIndex + 1).padStart(2, '0')}
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={set.weight === 0 ? '' : (set.weight ?? '')}
                            placeholder={set.weight === '' || set.weight === null || set.weight === undefined
                              ? String(exercise.defaultWeight ?? '')
                              : ''}
                            aria-label={`${exercise.name}, série ${setIndex + 1}, peso em quilos`}
                            onChange={(e) => updateSet(exIndex, setIndex, 'weight', e.target.value)}
                            className="h-10 min-w-0 rounded-lg border border-white/[0.06] bg-[#0b0d11] px-2 text-center text-sm font-semibold tabular-nums placeholder:text-gray-600 focus:border-blue-500 focus:outline-none"
                          />
                          <input
                            type="number"
                            min="0"
                            value={set.reps === 0 ? '' : (set.reps ?? '')}
                            placeholder={set.reps === '' || set.reps === null || set.reps === undefined
                              ? String(exercise.defaultReps ?? '')
                              : ''}
                            aria-label={`${exercise.name}, série ${setIndex + 1}, repetições`}
                            onChange={(e) => updateSet(exIndex, setIndex, 'reps', e.target.value)}
                            className="h-10 min-w-0 rounded-lg border border-white/[0.06] bg-[#0b0d11] px-2 text-center text-sm font-semibold tabular-nums placeholder:text-gray-600 focus:border-blue-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => toggleSetComplete(exIndex, setIndex)}
                            aria-label={`${set.completed ? 'Desmarcar' : 'Concluir'} série ${setIndex + 1} de ${exercise.name}`}
                            aria-pressed={Boolean(set.completed)}
                            className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                              set.completed
                                ? 'bg-green-500 text-white shadow-[0_0_16px_rgba(34,197,94,0.2)]'
                                : 'border border-white/10 bg-[#0b0d11] text-gray-500 hover:border-green-500/40 hover:text-green-400'
                            }`}
                            data-testid={`complete-set-${exIndex}-${setIndex}`}
                          >
                            <Check size={16} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <Button
                      onClick={() => addSet(exIndex)}
                      variant="ghost"
                      className="mt-2 h-9 w-full rounded-xl text-sm text-blue-300 hover:bg-blue-500/10"
                      data-testid={`add-set-${exIndex}`}
                    >
                      <Plus size={15} />
                      Adicionar série
                    </Button>
                  </div>
                </section>
              );
            })}

            <Button
              onClick={addExercise}
              variant="outline"
              className="h-11 w-full rounded-xl border-dashed border-white/15 bg-white/[0.02] text-sm text-gray-300 hover:bg-white/[0.06]"
              data-testid="add-another-exercise-button"
            >
              <Plus size={17} />
              Adicionar exercício
            </Button>
          </>
        )}

        <div className="grid grid-cols-2 gap-3 pt-2">
          <Button
            onClick={discardWorkout}
            variant="outline"
            className="h-11 rounded-xl border-red-500/20 bg-red-500/[0.04] text-red-300 hover:bg-red-500/10"
            data-testid="discard-workout-button"
          >
            <Trash2 size={16} />
            Descartar
          </Button>
          <Button
            onClick={finishWorkout}
            className="h-11 rounded-xl bg-gradient-to-r from-green-600 to-emerald-500 font-semibold shadow-lg shadow-green-900/20 hover:from-green-500 hover:to-emerald-400"
            data-testid="finish-workout-button"
          >
            <Save size={16} />
            Finalizar
          </Button>
        </div>
      </main>

      <RestDurationDialog
        open={editingRestIndex !== null}
        onOpenChange={open => !open && setEditingRestIndex(null)}
        value={Number.parseInt(restTimeInput, 10) || 0}
        onChange={seconds => setRestTimeInput(String(seconds))}
        description={editingRestIndex !== null
          ? `Escolha o intervalo para ${exercises[editingRestIndex]?.name || 'este exercício'}.`
          : 'Escolha o intervalo entre as séries deste exercício.'}
        onSave={saveRestTime}
        saveLabel="Salvar descanso"
      />

      <ExerciseReorderDialog
        open={showReorderDialog}
        onOpenChange={setShowReorderDialog}
        exercises={exercises}
        onSave={setExercises}
      />
    </div>
  );
};

export default ActiveWorkout;
