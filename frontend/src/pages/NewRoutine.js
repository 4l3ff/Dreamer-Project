import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useLocation, useBlocker } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { ArrowLeft, Plus, Link2, Search, Dumbbell, Clock3, ChevronDown, Trash2, GripVertical } from 'lucide-react';
import { useExerciseDrag } from '../utils/useExerciseDrag';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { addItem, deleteItem, updateItem, getItem } from '../utils/db';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import ExerciseOptionsMenu from '../components/ExerciseOptionsMenu';
import ExerciseReorderDialog from '../components/ExerciseReorderDialog';
import RestDurationDialog from '../components/RestDurationDialog';
import { getExercisePoster } from '../utils/exerciseMedia';
import VideoThumbnail from '../components/VideoThumbnail';
import { matchesExercise } from '../utils/searchText';

const formatRoutineRestClock = (seconds) => {
  const normalizedSeconds = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(normalizedSeconds / 60);
  const remainder = normalizedSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
};

const SUPERSET_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#eab308', // yellow
  '#22c55e', // green
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#8b5cf6', // purple
  '#ec4899', // pink
];

const NewRoutine = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const { folders, exercises: exerciseLibrary, refreshData, routineDraft, setRoutineDraft, userProfile } = useApp();
  const matchingDraft = routineDraft && (routineDraft.id || null) === (id || null)
    ? routineDraft
    : null;
  const initialRoutine = location.state?.routineData || matchingDraft || {};
  const [isEditing] = useState(!!id);

  const [name, setName] = useState(initialRoutine.name || '');
  const [folderId, setFolderId] = useState(initialRoutine.folderId || 'none');
  const [exercises, setExercises] = useState(initialRoutine.exercises || []);
  const { handle: dragHandle, draggedId } = useExerciseDrag(setExercises);
  const [createdAt, setCreatedAt] = useState(initialRoutine.createdAt || null);
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [showSupersetDialog, setShowSupersetDialog] = useState(false);
  const [showReorderDialog, setShowReorderDialog] = useState(false);
  const [restPickerExerciseIndex, setRestPickerExerciseIndex] = useState(null);
  const [currentExerciseForSuperset, setCurrentExerciseForSuperset] = useState(null);
  const [replacingExerciseIndex, setReplacingExerciseIndex] = useState(null);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [selectedExercises, setSelectedExercises] = useState([]);
  const [supersets, setSupersets] = useState(initialRoutine.supersets || []);
  const allowExit = useRef(false);
  const nameInput = useRef(null);
  const addExerciseButton = useRef(null);
  const hasNewDraft = !id && Boolean(name.trim() || folderId !== 'none' || exercises.length || supersets.length);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (allowExit.current || !hasNewDraft || currentLocation.pathname === nextLocation.pathname) return false;
    return !((nextLocation.pathname === '/exercicios' && nextLocation.state?.fromRoutine)
      || nextLocation.pathname.startsWith('/exercicios/'));
  });

  useEffect(() => {
    if (!hasNewDraft) return undefined;
    const warnBeforeUnload = event => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [hasNewDraft]);
  const defaultRestTime = userProfile?.preferences?.defaultRestEnabled
    ? userProfile.preferences.defaultRestTime
    : 0;
  const selectedRestExercise = restPickerExerciseIndex === null
    ? null
    : exercises[restPickerExerciseIndex];
  const selectedRestSeconds = Math.max(0, Math.min(300, Number(selectedRestExercise?.restTime) || 0));

  useEffect(() => {
    if (id && !location.state?.routineData && !matchingDraft) {
      loadRoutine();
    }
  }, [id, location.state, matchingDraft]);

  useEffect(() => {
    setRoutineDraft({ id: id || null, name, folderId, exercises, supersets, createdAt });
  }, [id, name, folderId, exercises, supersets, createdAt, setRoutineDraft]);

  const loadRoutine = async () => {
    try {
      const routine = await getItem('routines', id);
      if (routine) {
        setName(routine.name);
        setFolderId(routine.folderId || 'none');
        setExercises(routine.exercises || []);
        setSupersets(routine.supersets || []);
        setCreatedAt(routine.createdAt || null);
      }
    } catch (error) {
      console.error('Error loading routine:', error);
      toast.error('Erro ao carregar rotina');
    }
  };

  const addExerciseFromLibrary = (exercise) => {
    if (replacingExerciseIndex !== null) {
      setExercises(current => current.map((currentExercise, index) => (
        index === replacingExerciseIndex
          ? {
            ...currentExercise,
            ...exercise,
            id: currentExercise.id,
            exerciseId: exercise.id,
            sets: currentExercise.sets,
            restTime: currentExercise.restTime,
            note: currentExercise.note,
            supersetId: currentExercise.supersetId,
          }
          : currentExercise
      )));
      setReplacingExerciseIndex(null);
      setShowExerciseDialog(false);
      toast.success('Exercício substituído!');
      return;
    }

    const newExercise = {
      ...exercise,
      exerciseId: exercise.id,
      id: `exercise_${Date.now()}_${Math.random()}`,
      sets: Array(3).fill(null).map(() => ({
        weight: '',
        reps: '',
        completed: false,
      })),
      restTime: defaultRestTime,
      note: '',
      supersetId: null,
    };
    setExercises(current => [...current, newExercise]);
    setShowExerciseDialog(false);
  };

  const removeExercise = (index) => {
    const exercise = exercises[index];
    const superset = supersets.find(item => item.id === exercise.supersetId);
    const remainingIds = (superset?.exerciseIds || []).filter(idValue => idValue !== exercise.id);
    const clearMemberIds = remainingIds.length <= 1 ? (superset?.exerciseIds || []) : [exercise.id];

    if (superset) {
      setSupersets(remainingIds.length <= 1
        ? supersets.filter(item => item.id !== superset.id)
        : supersets.map(item => item.id === superset.id ? { ...item, exerciseIds: remainingIds } : item));
    }
    setExercises(current => current
      .filter(item => item.id !== exercise.id)
      .map(item => clearMemberIds.includes(item.id) ? { ...item, supersetId: null } : item));
  };

  const updateExercise = (index, field, value) => {
    setExercises(current => current.map((exercise, currentIndex) => (
      currentIndex === index ? { ...exercise, [field]: value } : exercise
    )));
  };

  const updateSetCount = (exerciseIndex, value) => {
    setExercises(current => current.map((exercise, index) => {
      if (index !== exerciseIndex) return exercise;
      const nextExercise = { ...exercise, setCountDraft: value };
      const count = Number.parseInt(value, 10);
      if (value !== '' && Number.isInteger(count) && count > 0 && count <= 30) {
        nextExercise.sets = Array(count).fill(null).map((_, setIndex) => (
          exercise.sets[setIndex] || { weight: '', reps: '', completed: false }
        ));
      }
      return nextExercise;
    }));
  };

  const commitSetCount = (exerciseIndex) => {
    setExercises(current => current.map((exercise, index) => {
      if (index !== exerciseIndex) return exercise;
      const count = Number.parseInt(exercise.setCountDraft, 10);
      const finalCount = Number.isInteger(count) && count > 0 ? Math.min(count, 30) : (exercise.sets?.length || 3);
      return {
        ...exercise,
        setCountDraft: undefined,
        sets: Array(finalCount).fill(null).map((_, setIndex) => (
          exercise.sets[setIndex] || { weight: '', reps: '', completed: false }
        )),
      };
    }));
  };

  const updateFirstSet = (exerciseIndex, field, value) => {
    const defaultField = field === 'weight' ? 'defaultWeight' : 'defaultReps';
    setExercises(current => current.map((exercise, index) => {
      if (index !== exerciseIndex) return exercise;
      const sets = [...(exercise.sets || [])];
      sets[0] = { ...(sets[0] || { weight: '', reps: '', completed: false }), [field]: value };
      return { ...exercise, [defaultField]: value, sets };
    }));
  };

  const openSupersetDialog = (exerciseIndex) => {
    setCurrentExerciseForSuperset(exerciseIndex);
    setShowSupersetDialog(true);
  };

  const createSuperset = (targetExerciseIndex) => {
    if (currentExerciseForSuperset === null) return;
    
    const exercise1 = exercises[currentExerciseForSuperset];
    const exercise2 = exercises[targetExerciseIndex];

    // Check if either exercise is already in a superset
    const existingSuperset1 = supersets.find(s => s.exerciseIds.includes(exercise1.id));
    const existingSuperset2 = supersets.find(s => s.exerciseIds.includes(exercise2.id));

    if (existingSuperset1 && existingSuperset2 && existingSuperset1.id === existingSuperset2.id) {
      toast.error('Exercícios já estão no mesmo superset');
      setShowSupersetDialog(false);
      return;
    }

    let newSupersets = [...supersets];
    let newExercises = [...exercises];

    if (existingSuperset1) {
      // Add exercise2 to existing superset
      newSupersets = newSupersets.map(s => 
        s.id === existingSuperset1.id 
          ? { ...s, exerciseIds: [...s.exerciseIds, exercise2.id] }
          : s
      );
      newExercises[targetExerciseIndex].supersetId = existingSuperset1.id;
    } else if (existingSuperset2) {
      // Add exercise1 to existing superset
      newSupersets = newSupersets.map(s => 
        s.id === existingSuperset2.id 
          ? { ...s, exerciseIds: [...s.exerciseIds, exercise1.id] }
          : s
      );
      newExercises[currentExerciseForSuperset].supersetId = existingSuperset2.id;
    } else {
      // Create new superset
      const newSupersetId = `superset_${Date.now()}`;
      const colorIndex = supersets.length % SUPERSET_COLORS.length;
      
      newSupersets.push({
        id: newSupersetId,
        exerciseIds: [exercise1.id, exercise2.id],
        color: SUPERSET_COLORS[colorIndex],
      });

      newExercises[currentExerciseForSuperset].supersetId = newSupersetId;
      newExercises[targetExerciseIndex].supersetId = newSupersetId;
    }

    setSupersets(newSupersets);
    setExercises(newExercises);
    setShowSupersetDialog(false);
    toast.success('Superset criado!');
  };

  const getSupersetColor = (exerciseId) => {
    const superset = supersets.find(s => s.exerciseIds.includes(exerciseId));
    return superset?.color || null;
  };

  const removeFromSuperset = (index) => {
    const exercise = exercises[index];
    const superset = supersets.find(item => item.id === exercise.supersetId);
    if (!superset) return;
    const remainingIds = (superset.exerciseIds || []).filter(memberId => memberId !== exercise.id);
    const clearMemberIds = remainingIds.length <= 1 ? superset.exerciseIds : [exercise.id];
    setSupersets(remainingIds.length <= 1
      ? supersets.filter(item => item.id !== superset.id)
      : supersets.map(item => item.id === superset.id ? { ...item, exerciseIds: remainingIds } : item));
    setExercises(current => current.map(item => (
      clearMemberIds.includes(item.id) ? { ...item, supersetId: null } : item
    )));
    toast.success('Exercício removido do superset');
  };

  const replaceExercise = (index) => {
    setReplacingExerciseIndex(index);
    setShowExerciseDialog(true);
  };

  const openExerciseDetails = exercise => {
    setRoutineDraft({ id: id || null, name, folderId, exercises, supersets, createdAt });
    navigate(`/exercicios/${encodeURIComponent(exercise.exerciseId || exercise.id)}`, { state: { exercise } });
  };

  const addSelectedExercises = () => {
    const additions = selectedExercises.map(exercise => ({
      ...exercise, exerciseId: exercise.id,
      id: `exercise_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      sets: Array.from({ length: 3 }, () => ({ weight: '', reps: '', completed: false })),
      restTime: defaultRestTime, note: '', supersetId: null,
    }));
    setExercises(current => [...current, ...additions]);
    setSelectedExercises([]);
    setExerciseSearch('');
    setShowExerciseDialog(false);
    requestAnimationFrame(() => addExerciseButton.current?.scrollIntoView({ block: 'end' }));
  };

  const openExerciseLibrary = () => {
    setRoutineDraft({
      id: id || null,
      name,
      folderId,
      exercises,
      supersets,
      createdAt,
    });
    navigate('/exercicios', { state: { fromRoutine: true } });
  };

  const saveRoutine = async () => {
    if (!name.trim()) {
      toast.error('Digite um nome para a rotina');
      if (blocker.state === 'blocked') blocker.reset();
      nameInput.current?.focus();
      return;
    }

    const routine = {
      id: isEditing ? id : `routine_${Date.now()}`,
      name: name.trim(),
      folderId: folderId === 'none' ? null : folderId,
      exercises: exercises.map(exercise => {
        const savedExercise = { ...exercise };
        delete savedExercise.setCountDraft;
        return savedExercise;
      }),
      supersets: supersets,
      createdAt: createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      if (isEditing) {
        await updateItem('routines', routine);
        toast.success('Rotina atualizada!');
      } else {
        await addItem('routines', routine);
        toast.success('Rotina criada!');
      }
      await refreshData();
      allowExit.current = true;
      setRoutineDraft(null);
      if (blocker.state === 'blocked') blocker.proceed();
      else navigate('/treino');
    } catch (error) {
      console.error('Error saving routine:', error);
      toast.error('Erro ao salvar rotina');
    }
  };

  const deleteRoutine = async () => {
    if (!id || !window.confirm('Excluir permanentemente esta rotina? Os treinos já registrados não serão apagados.')) return;
    try {
      await deleteItem('routines', id);
      await refreshData();
      setRoutineDraft(null);
      toast.success('Rotina excluída');
      navigate('/treino', { replace: true });
    } catch (error) {
      console.error('Error deleting routine:', error);
      toast.error('Não foi possível excluir a rotina');
    }
  };

  return (
    <div className="min-h-screen bg-[#090a0e] text-white pb-10">
      {/* Header */}
      <div className="sticky top-0 bg-[#090a0e]/95 backdrop-blur-xl border-b border-white/[0.06] z-10">
        <div className="max-w-md mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              onClick={() => {
                navigate('/treino');
              }}
              variant="ghost"
              size="icon"
              data-testid="back-button"
            >
              <ArrowLeft size={24} />
            </Button>
            <div className="text-center">
              <h1 className="text-lg font-bold tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                {isEditing ? 'Editar Rotina' : 'Nova Rotina'}
              </h1>
              <p className="text-[10px] text-gray-500">
                {exercises.length} {exercises.length === 1 ? 'exercício' : 'exercícios'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {isEditing && (
                <Button
                  type="button"
                  onClick={deleteRoutine}
                  variant="ghost"
                  size="icon"
                  aria-label="Excluir rotina"
                  title="Excluir rotina"
                  className="h-9 w-9 rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300"
                >
                  <Trash2 size={17} />
                </Button>
              )}
              <Button
                onClick={saveRoutine}
                className="h-9 rounded-xl bg-blue-500 px-4 hover:bg-blue-400"
                data-testid="save-routine-button"
              >
                Salvar
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-md mx-auto px-4 pt-5">
        <div className="mb-6 space-y-4 rounded-2xl border border-white/[0.06] bg-[#14171d] p-4">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-400">Nome da rotina</label>
            <Input
              ref={nameInput}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Push Day, Upper Body"
              className="h-12 rounded-xl border-white/[0.08] bg-[#0d0f13]"
              data-testid="routine-name-input"
            />
          </div>

          {folders.length > 0 && (
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-400">Pasta opcional</label>
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#0d0f13] px-3 text-sm text-white outline-none focus:border-blue-500"
                data-testid="folder-select"
              >
                <option value="none">Nenhuma pasta</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Exercises */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Exercícios</h2>
          </div>

          {exercises.length === 0 ? (
            <div className="mb-4 rounded-3xl border border-dashed border-white/10 bg-[#13161c] px-5 py-8 text-center">
              <p className="text-sm text-gray-400 mb-4">Nenhum exercício adicionado</p>
              <Button
                ref={addExerciseButton}
                onClick={() => setShowExerciseDialog(true)}
                className="bg-blue-500 hover:bg-blue-600"
                data-testid="add-exercise-button"
              >
                <Plus size={20} className="mr-2" />
                Adicionar Exercício
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-3 mb-4">
                {exercises.map((exercise, index) => {
                  const supersetColor = getSupersetColor(exercise.id);
                  const media = exercise.media || exercise.image;
                  const mediaType = exercise.mediaType || '';
                  const poster = getExercisePoster(exercise);
                  
                  return (
                    <div
                      key={exercise.id}
                      data-exercise-row={String(exercise.id)}
                      className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#171a21] to-[#121419] p-3.5"
                      style={{ ...(supersetColor ? { borderLeft: `4px solid ${supersetColor}` } : {}),
                        opacity: draggedId === String(exercise.id) ? 0.75 : 1 }}
                    >
                      <div className="flex items-start gap-3">
                        <button type="button" {...dragHandle(exercise.id)} aria-label={`Arrastar ${exercise.name}`}
                          className="touch-none cursor-grab self-center py-3 text-gray-500 active:cursor-grabbing">
                          <GripVertical size={18} />
                        </button>
                        {poster || (media && !mediaType.startsWith('video/')) ? (
                          <img src={poster || media} alt="" className="mt-0.5 h-12 w-12 shrink-0 rounded-xl bg-black object-cover" />
                        ) : media && mediaType.startsWith('video/') ? (
                          <VideoThumbnail src={media} className="mt-0.5 h-12 w-12 shrink-0 rounded-xl" />
                        ) : (
                          <span className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300">
                            <Dumbbell size={20} />
                          </span>
                        )}
                        
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <div className="min-w-0">
                              <button type="button" onClick={() => openExerciseDetails(exercise)}
                                className="truncate text-left font-semibold hover:text-blue-300">
                                {exercise.name}
                              </button>
                              {supersetColor && (
                                <div
                                  className="mt-1 inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold"
                                  style={{ backgroundColor: `${supersetColor}33`, color: supersetColor }}
                                >
                                  <Link2 size={12} />
                                  Superset
                                </div>
                              )}
                            </div>
                            <ExerciseOptionsMenu
                              onReorder={() => setShowReorderDialog(true)}
                              onReplace={() => replaceExercise(index)}
                              onRemoveFromSuperset={() => removeFromSuperset(index)}
                              onRemove={() => removeExercise(index)}
                              hasSuperset={Boolean(exercise.supersetId)}
                            />
                          </div>

                          <div className="space-y-2">
                            <Input
                              value={exercise.note || ''}
                              onChange={(e) => updateExercise(index, 'note', e.target.value)}
                              placeholder="Nota do exercício (opcional)"
                              className="h-10 rounded-xl border-white/[0.07] bg-[#0d0f13] text-sm"
                            />
                            
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="block text-xs text-gray-400 mb-1">Séries</label>
                                <Input
                                  type="number"
                                  value={exercise.setCountDraft ?? exercise.sets?.length ?? 3}
                                  onChange={(e) => updateSetCount(index, e.target.value)}
                                  onBlur={() => commitSetCount(index)}
                                  className="h-10 rounded-xl border-white/[0.07] bg-[#0d0f13] text-sm"
                                  min="1"
                                  max="30"
                                />
                              </div>
                              <div>
                                <label className="block text-xs text-gray-400 mb-1">KG Inicial</label>
                                <Input
                                  type="number"
                                  value={exercise.sets?.[0]?.weight === 0 ? '' : (exercise.sets?.[0]?.weight ?? '')}
                                  onChange={(e) => updateFirstSet(index, 'weight', e.target.value)}
                                  className="h-10 rounded-xl border-white/[0.07] bg-[#0d0f13] text-sm"
                                  step="0.5"
                                  min="0"
                                />
                              </div>
                              <div>
                                <label className="block text-xs text-gray-400 mb-1">Reps Inicial</label>
                                <Input
                                  type="number"
                                  value={exercise.sets?.[0]?.reps === 0 ? '' : (exercise.sets?.[0]?.reps ?? '')}
                                  onChange={(e) => updateFirstSet(index, 'reps', e.target.value)}
                                  className="h-10 rounded-xl border-white/[0.07] bg-[#0d0f13] text-sm"
                                  min="1"
                                />
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setRestPickerExerciseIndex(index)}
                              aria-label={`Configurar descanso de ${exercise.name}`}
                              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-gray-500 transition hover:bg-white/[0.04] hover:text-gray-300"
                            >
                              <Clock3 size={13} className="shrink-0 text-gray-500" />
                              <span>Descanso</span>
                              <span className="font-mono tabular-nums text-gray-400">
                                {formatRoutineRestClock(exercise.restTime ?? 0)}
                              </span>
                              <ChevronDown size={12} className="shrink-0 text-gray-600" />
                            </button>

                            <Button
                              onClick={() => openSupersetDialog(index)}
                              variant="outline"
                              size="sm"
                              className="mt-2 h-10 w-full rounded-xl border-white/10"
                            >
                              <Link2 size={14} className="mr-2" />
                              {exercise.supersetId ? 'Gerenciar Superset' : 'Adicionar Superset'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Button
                ref={addExerciseButton}
                onClick={() => setShowExerciseDialog(true)}
                variant="outline"
                className="h-11 w-full rounded-xl border-white/10"
                data-testid="add-another-exercise-button"
              >
                <Plus size={20} className="mr-2" />
                Adicionar Exercício
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Exercise Library Dialog */}
      <Dialog open={showExerciseDialog} onOpenChange={open => {
        setShowExerciseDialog(open);
        if (!open) {
          setReplacingExerciseIndex(null);
          setSelectedExercises([]);
          setExerciseSearch('');
        }
      }}>
        <DialogContent onOpenAutoFocus={event => event.preventDefault()}
          className="flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-md flex-col gap-0 overflow-hidden rounded-2xl border-white/10 bg-[#151820] p-0 text-white">
          <DialogHeader className="shrink-0 px-5 pr-12 pt-5 text-left">
            <DialogTitle>{replacingExerciseIndex === null ? 'Selecionar exercício' : 'Substituir exercício'}</DialogTitle>
            <DialogDescription>
              {replacingExerciseIndex === null
                ? 'Selecione um ou mais exercícios para incluir na rotina.'
                : 'Escolha o exercício que vai substituir o atual. Séries e descanso serão mantidos.'}
            </DialogDescription>
          </DialogHeader>
          <div className="flex min-h-0 flex-col gap-2 px-4 pb-4 pt-4">
            <div className="relative shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <Input
                value={exerciseSearch}
                onChange={event => setExerciseSearch(event.target.value)}
                placeholder="Buscar por exercício, músculo ou equipamento"
                className="h-11 rounded-xl border-white/10 bg-[#0d0f13] pl-10"
                aria-label="Buscar exercícios"
              />
            </div>
            <div className="min-h-0 space-y-2 overflow-y-auto overscroll-contain">
            {exerciseLibrary.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-gray-400 mb-4">Sua biblioteca está vazia.</p>
                <Button onClick={openExerciseLibrary} className="bg-blue-500 hover:bg-blue-600">
                  Cadastrar exercício
                </Button>
              </div>
            ) : (
              <>
                {exerciseLibrary
                  .filter(exercise => matchesExercise(exercise, exerciseSearch))
                  .map((exercise) => {
                    const media = exercise.media || exercise.image;
                    const poster = getExercisePoster(exercise);
                    const isVideo = exercise.mediaType?.startsWith('video/');
                    return (
                      <div
                        key={exercise.id}
                        onClick={() => replacingExerciseIndex !== null ? addExerciseFromLibrary(exercise)
                          : setSelectedExercises(current => current.some(item => item.id === exercise.id)
                            ? current.filter(item => item.id !== exercise.id) : [...current, exercise])}
                        role="button"
                        tabIndex={0}
                        onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.click(); }}
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/[0.07] bg-[#0d0f13] p-3 transition-colors hover:border-blue-500/30"
                      >
                        {poster || (media && !isVideo) ? (
                          <img src={poster || media} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-black object-cover" />
                        ) : media && isVideo ? (
                          <VideoThumbnail src={media} className="h-14 w-14 shrink-0 rounded-lg" />
                        ) : (
                          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-300">
                            <Dumbbell size={21} />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-semibold">{exercise.name}</h3>
                          <p className="mt-1 truncate text-xs text-gray-400">
                            {[exercise.muscleGroup, exercise.equipment].filter(Boolean).join(' · ') || 'Grupo muscular não informado'}
                          </p>
                        </div>
                        {replacingExerciseIndex === null && <span className={`text-lg ${selectedExercises.some(item => item.id === exercise.id) ? 'text-blue-400' : 'text-gray-600'}`}>
                          {selectedExercises.some(item => item.id === exercise.id) ? '✓' : '+'}
                        </span>}
                      </div>
                    );
                  })}
                {exerciseLibrary.filter(exercise => matchesExercise(exercise, exerciseSearch)).length === 0 && (
                  <p className="py-5 text-center text-sm text-gray-500">Nenhum exercício encontrado.</p>
                  )}
                <Button onClick={openExerciseLibrary} variant="outline" className="w-full">
                  Cadastrar novo exercício
                </Button>
              </>
            )}
            </div>
            {replacingExerciseIndex === null && exerciseLibrary.length > 0 && (
              <Button disabled={!selectedExercises.length} onClick={addSelectedExercises}
                className="w-full shrink-0 bg-blue-500 hover:bg-blue-600">
                Adicionar selecionados ({selectedExercises.length})
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={blocker.state === 'blocked'} onOpenChange={open => {
        if (!open && blocker.state === 'blocked') blocker.reset();
      }}>
        <DialogContent className="max-w-sm rounded-2xl border-white/10 bg-[#171a21] text-white">
          <DialogHeader>
            <DialogTitle>Salvar a nova rotina?</DialogTitle>
            <DialogDescription className="text-gray-400">
              Você começou a criar uma rotina. Salve antes de sair para não perder suas alterações.
            </DialogDescription>
          </DialogHeader>
          <Button onClick={saveRoutine} className="bg-blue-500 hover:bg-blue-600">Salvar rotina</Button>
          <Button variant="outline" onClick={() => {
            if (blocker.state !== 'blocked') return;
            allowExit.current = true;
            setRoutineDraft(null);
            blocker.proceed();
          }} className="text-red-400">Descartar alterações</Button>
          <Button variant="ghost" onClick={() => blocker.state === 'blocked' && blocker.reset()}>
            Continuar editando
          </Button>
        </DialogContent>
      </Dialog>

      <RestDurationDialog
        open={restPickerExerciseIndex !== null}
        onOpenChange={open => !open && setRestPickerExerciseIndex(null)}
        value={selectedRestSeconds}
        onChange={seconds => updateExercise(restPickerExerciseIndex, 'restTime', seconds)}
        description={selectedRestExercise
          ? `Escolha o intervalo para ${selectedRestExercise.name}.`
          : 'Escolha o intervalo entre as séries deste exercício.'}
        onSave={() => setRestPickerExerciseIndex(null)}
        saveLabel="Aplicar descanso"
      />

      <ExerciseReorderDialog
        open={showReorderDialog}
        onOpenChange={setShowReorderDialog}
        exercises={exercises}
        onSave={setExercises}
      />

      {/* Superset Dialog */}
      <Dialog open={showSupersetDialog} onOpenChange={setShowSupersetDialog}>
        <DialogContent className="bg-[#1a1a1b] border-gray-800">
          <DialogHeader>
            <DialogTitle>Vincular com Superset</DialogTitle>
            <DialogDescription>Selecione outro exercício para agrupar com este superset.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 pt-4">
            <p className="text-sm text-gray-400 mb-4">
              Selecione o exercício que deseja vincular:
            </p>
            {exercises.map((exercise, index) => {
              if (index === currentExerciseForSuperset) return null;
              
              return (
                <div
                  key={exercise.id}
                  onClick={() => createSuperset(index)}
                  className="p-4 bg-[#111] rounded-xl border border-gray-800 hover:border-blue-500 cursor-pointer transition-colors"
                >
                  <h3 className="font-semibold">{exercise.name}</h3>
                  {exercise.supersetId && (
                    <p className="text-xs text-gray-500 mt-1">Já em superset</p>
                  )}
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NewRoutine;
