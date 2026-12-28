import React, { useRef, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { ArrowLeft, Plus, Search, Dumbbell, Pencil, ChevronRight, ImagePlus, Link2, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { addItem, deleteItem, updateItem, getItem } from '../utils/db';
import { matchesExercise } from '../utils/searchText';
import { toast } from 'sonner';
import { createMediaPoster, getExercisePoster } from '../utils/exerciseMedia';
import VideoThumbnail from '../components/VideoThumbnail';
import { getExerciseReferenceUrl } from '../utils/repCountUrl';
import { getExerciseSetup } from '../utils/exerciseGuidance';

const ExerciseLibrary = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    exercises,
    refreshData,
    setActiveWorkout,
    activeWorkout,
    routineDraft,
    setRoutineDraft,
    userProfile,
  } = useApp();
  const {
    fromWorkout,
    fromRoutine: routeFromRoutine,
    routineData: routeRoutineData,
    replaceExerciseId,
  } = location.state || {};
  const fromRoutine = routeFromRoutine || Boolean(routeRoutineData);
  const manageLibrary = Boolean(location.state?.manageLibrary);
  const routineData = routeRoutineData || routineDraft;

  const [searchTerm, setSearchTerm] = useState('');
  const [pendingExercise, setPendingExercise] = useState(null);
  const [showNewExercise, setShowNewExercise] = useState(false);
  const [editingExercise, setEditingExercise] = useState(null);
  const [newExerciseName, setNewExerciseName] = useState('');
  const [newExerciseMuscleGroup, setNewExerciseMuscleGroup] = useState('');
  const [newExerciseSecondaryMuscleGroup, setNewExerciseSecondaryMuscleGroup] = useState('');
  const [newExerciseEquipment, setNewExerciseEquipment] = useState('');
  const [newExerciseDescription, setNewExerciseDescription] = useState('');
  const [newExerciseSetup, setNewExerciseSetup] = useState('');
  const [newExerciseInstructions, setNewExerciseInstructions] = useState('');
  const [newExerciseLink, setNewExerciseLink] = useState('');
  const [newExerciseMedia, setNewExerciseMedia] = useState(null);
  const [newExerciseMediaType, setNewExerciseMediaType] = useState('');
  const [newExercisePoster, setNewExercisePoster] = useState(null);
  const [isGeneratingPoster, setIsGeneratingPoster] = useState(false);
  const posterRequestId = useRef(0);

  const filteredExercises = exercises.filter(ex => matchesExercise(ex, searchTerm));

  const handleMediaUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Escolha uma mídia de até 10 MB');
      event.target.value = '';
      return;
    }

    const requestId = ++posterRequestId.current;
    setIsGeneratingPoster(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (requestId !== posterRequestId.current) return;
      setNewExerciseMedia(reader.result);
      setNewExerciseMediaType(file.type);
      setNewExercisePoster(null);
      createMediaPoster(file)
        .then(poster => {
          if (requestId === posterRequestId.current) setNewExercisePoster(poster);
        })
        .catch(error => {
          if (requestId !== posterRequestId.current) return;
          console.error('Error creating exercise media poster:', error);
          toast.error('A mídia foi carregada, mas não foi possível gerar sua miniatura');
        })
        .finally(() => {
          if (requestId === posterRequestId.current) setIsGeneratingPoster(false);
        });
    };
    reader.onerror = () => {
      if (requestId !== posterRequestId.current) return;
      setIsGeneratingPoster(false);
      toast.error('Não foi possível ler essa mídia');
    };
    reader.readAsDataURL(file);
  };

  const goBack = () => {
    navigate(-1);
  };

  const createExercise = async () => {
    if (!newExerciseName.trim()) {
      toast.error('Digite um nome para o exercício');
      return;
    }

    const customUrl = newExerciseLink.trim();
    if (customUrl) {
      try {
        const parsedUrl = new URL(customUrl);
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('Protocolo de URL não permitido');
      } catch (error) {
        toast.error('Informe um link válido começando com https:// ou http://');
        return;
      }
    }

    const exercise = {
      ...editingExercise,
      id: editingExercise?.id || `exercise_${Date.now()}`,
      name: newExerciseName.trim(),
      muscleGroup: newExerciseMuscleGroup.trim(),
      secondaryMuscleGroup: newExerciseSecondaryMuscleGroup.trim(),
      equipment: newExerciseEquipment.trim(),
      description: newExerciseDescription.trim(),
      setup: newExerciseSetup.trim(),
      instructions: newExerciseInstructions.trim(),
      customUrl: customUrl || null,
      referenceDisabled: editingExercise?.id === 'builtin_triceps_kickback',
      image: newExerciseMediaType.startsWith('image/') ? newExerciseMedia : null,
      media: newExerciseMedia,
      poster: newExercisePoster,
      mediaType: newExerciseMediaType,
      createdAt: editingExercise?.createdAt || new Date().toISOString(),
    };

    try {
      if (editingExercise) {
        await updateItem('exercises', exercise);
      } else {
        await addItem('exercises', exercise);
      }
      await refreshData();
      toast.success(editingExercise ? 'Exercício atualizado!' : 'Exercício criado!');
      setShowNewExercise(false);
      setEditingExercise(null);
      setNewExerciseName('');
      setNewExerciseMuscleGroup('');
      setNewExerciseSecondaryMuscleGroup('');
      setNewExerciseEquipment('');
      setNewExerciseDescription('');
      setNewExerciseSetup('');
      setNewExerciseInstructions('');
      setNewExerciseLink('');
      setNewExerciseMedia(null);
      setNewExerciseMediaType('');
      setNewExercisePoster(null);
      posterRequestId.current += 1;
      setIsGeneratingPoster(false);
      if (!manageLibrary && (fromWorkout || fromRoutine)) selectExercise(exercise);
    } catch (error) {
      console.error('Error saving exercise:', error);
      toast.error(editingExercise ? 'Erro ao atualizar exercício' : 'Erro ao criar exercício');
    }
  };

  const openNewExercise = () => {
    setEditingExercise(null);
    setNewExerciseName('');
    setNewExerciseMuscleGroup('');
    setNewExerciseSecondaryMuscleGroup('');
    setNewExerciseEquipment('');
    setNewExerciseDescription('');
    setNewExerciseSetup('');
    setNewExerciseInstructions('');
    setNewExerciseLink('');
    setNewExerciseMedia(null);
    setNewExerciseMediaType('');
    setNewExercisePoster(null);
    posterRequestId.current += 1;
    setIsGeneratingPoster(false);
    setShowNewExercise(true);
  };

  const openEditExercise = (exercise) => {
    setEditingExercise(exercise);
    setNewExerciseName(exercise.name || '');
    setNewExerciseMuscleGroup(exercise.muscleGroup || '');
    setNewExerciseSecondaryMuscleGroup(exercise.secondaryMuscleGroup || '');
    setNewExerciseEquipment(exercise.equipment || '');
    setNewExerciseDescription(exercise.description || '');
    setNewExerciseSetup(getExerciseSetup(exercise));
    setNewExerciseInstructions(exercise.instructions || '');
    const isCatalogExercise = exercise.id?.startsWith('builtin_') || exercise.id?.startsWith('repdb_');
    setNewExerciseLink(exercise.customUrl || (isCatalogExercise ? getExerciseReferenceUrl(exercise) || '' : ''));
    setNewExerciseMedia(exercise.media || exercise.image || null);
    setNewExerciseMediaType(exercise.mediaType || '');
    setNewExercisePoster(exercise.poster || getExercisePoster(exercise));
    posterRequestId.current += 1;
    setIsGeneratingPoster(false);
    setShowNewExercise(true);
  };

  const deleteCustomExercise = async () => {
    if (!editingExercise?.id?.startsWith('exercise_')) return;
    if (!window.confirm(`Excluir permanentemente o exercício "${editingExercise.name}" da biblioteca?`)) return;
    try {
      await deleteItem('exercises', editingExercise.id);
      await refreshData();
      setShowNewExercise(false);
      setEditingExercise(null);
      toast.success('Exercício excluído da biblioteca');
    } catch (error) {
      console.error('Error deleting exercise:', error);
      toast.error('Não foi possível excluir o exercício');
    }
  };

  const selectExercise = (exercise, scope = null) => {
    if (fromWorkout && activeWorkout?.routineId && !replaceExerciseId && !scope) {
      setPendingExercise(exercise);
      return;
    }
    const exerciseData = {
      ...exercise,
      exerciseId: exercise.id,
      id: `exercise_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      sets: Array(3).fill(null).map(() => ({
        weight: '',
        reps: '',
        completed: false,
      })),
      restTime: userProfile?.preferences?.defaultRestEnabled
        ? userProfile.preferences.defaultRestTime
        : 0,
      note: '',
    };

    if (fromWorkout) {
      // Add to active workout
      if (activeWorkout) {
        const nextExercises = replaceExerciseId
          ? (activeWorkout.exercises || []).map(currentExercise => (
            currentExercise.id === replaceExerciseId
              ? {
                ...exerciseData,
                id: currentExercise.id,
                sets: currentExercise.sets,
                restTime: currentExercise.restTime,
                note: currentExercise.note,
                supersetId: currentExercise.supersetId,
              }
              : currentExercise
          ))
          : [...(activeWorkout.exercises || []), exerciseData];
        const updatedWorkout = {
          ...activeWorkout,
          exercises: nextExercises,
        };
        setActiveWorkout(updatedWorkout);
      }
      if (scope === 'routine' && activeWorkout?.routineId) {
        const saveToRoutine = async () => {
          try {
            const savedRoutine = await getItem('routines', activeWorkout.routineId);
            if (!savedRoutine) throw new Error('Rotina não encontrada');
            await updateItem('routines', { ...savedRoutine,
              exercises: [...(savedRoutine.exercises || []), { ...exerciseData, sets: exerciseData.sets.map(set => ({ ...set })) }],
              updatedAt: new Date().toISOString(),
            });
            await refreshData();
            toast.success('Exercício incluído na rotina');
          } catch (error) {
            console.error('Erro ao atualizar rotina:', error);
            toast.error('Treino atualizado, mas não foi possível atualizar a rotina');
          }
        };
        saveToRoutine();
      }
      setPendingExercise(null);
      sessionStorage.setItem('dreamer.scrollToEnd', '/treino/ativo');
      navigate(-1);
    } else if (fromRoutine && routineData) {
      const updatedExercises = [...(routineData.exercises || []), exerciseData];
      const updatedRoutine = { ...routineData, exercises: updatedExercises };
      setRoutineDraft(updatedRoutine);
      sessionStorage.setItem('dreamer.scrollToEnd', routineData.id ? `/rotina/${routineData.id}` : '/rotina/nova');
      navigate(-1);
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-white pb-6">
      {/* Header */}
      <div className="sticky top-0 bg-[#0a0a0b] border-b border-gray-800 z-10">
        <div className="max-w-md mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <Button
              onClick={goBack}
              variant="ghost"
              size="icon"
              data-testid="back-button"
            >
              <ArrowLeft size={24} />
            </Button>
            <h1 className="text-xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Biblioteca de Exercícios
            </h1>
            <Button
              onClick={openNewExercise}
              variant="ghost"
              size="icon"
              data-testid="new-exercise-button"
            >
              <Plus size={24} />
            </Button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar exercícios..."
              className="bg-[#1a1a1b] border-gray-800 pl-10"
              data-testid="search-exercise-input"
            />
          </div>
        </div>
      </div>

      {/* Exercise List */}
      <div className="max-w-md mx-auto px-4 pt-4">
        {filteredExercises.length === 0 ? (
          <div className="bg-[#1a1a1b] rounded-2xl p-8 border border-gray-800 text-center">
            <Dumbbell size={48} className="mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400 mb-4">
              {searchTerm ? 'Nenhum exercício encontrado' : 'Nenhum exercício cadastrado'}
            </p>
            <Button
              onClick={() => setShowNewExercise(true)}
              className="bg-blue-500 hover:bg-blue-600"
            >
              <Plus size={20} className="mr-2" />
              Criar Exercício
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredExercises.map((exercise) => {
              const media = exercise.media || exercise.image;
              const poster = getExercisePoster(exercise);
              const isVideo = exercise.mediaType?.startsWith('video/');
              return (
              <div
                key={exercise.id}
                onClick={() => {
                  if (manageLibrary) openEditExercise(exercise);
                  else if (fromWorkout || fromRoutine) selectExercise(exercise);
                  else navigate(`/exercicios/${encodeURIComponent(exercise.id)}`, { state: { exercise } });
                }}
                onKeyDown={event => {
                  if (event.key === 'Enter' && event.target === event.currentTarget) {
                    if (manageLibrary) openEditExercise(exercise);
                    else if (fromWorkout || fromRoutine) selectExercise(exercise);
                    else navigate(`/exercicios/${encodeURIComponent(exercise.id)}`, { state: { exercise } });
                  }
                }}
                role="button"
                tabIndex={0}
                data-testid={`exercise-${exercise.id}`}
                className={`bg-[#151820] rounded-2xl p-3.5 border border-white/[0.06] hover:border-white/15 transition-all ${
                  manageLibrary || fromWorkout || fromRoutine ? 'cursor-pointer' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  {poster || (media && !isVideo) ? (
                    <img src={poster || media} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                  ) : media && isVideo ? (
                    <VideoThumbnail src={media} className="h-12 w-12 shrink-0 rounded-xl" />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10">
                      <Dumbbell size={21} className="text-blue-400" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold">{exercise.name}</h3>
                    {(exercise.muscleGroup || exercise.secondaryMuscleGroup || exercise.equipment) && (
                      <p className="mt-1 truncate text-xs text-gray-500">
                        {[exercise.muscleGroup, exercise.equipment].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                  {(fromWorkout || fromRoutine) && <button type="button"
                    aria-label={`Detalhes de ${exercise.name}`}
                    onClick={event => {
                      event.stopPropagation();
                      navigate(`/exercicios/${encodeURIComponent(exercise.id)}`, { state: { exercise } });
                    }} className="rounded-lg p-2 text-gray-400 hover:text-blue-300">
                    <ChevronRight size={17} />
                  </button>}
                  {manageLibrary ? (
                    <Pencil size={16} className="shrink-0 text-gray-500" />
                  ) : !fromWorkout && !fromRoutine ? (
                    <ChevronRight size={17} className="shrink-0 text-gray-600" />
                  ) : null}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* New Exercise Dialog */}
      <Dialog open={showNewExercise} onOpenChange={open => {
        setShowNewExercise(open);
        if (!open) {
          setEditingExercise(null);
          posterRequestId.current += 1;
          setIsGeneratingPoster(false);
        }
      }}>
        <DialogContent className="flex max-h-[90vh] w-[calc(100%-2rem)] max-w-md flex-col gap-0 overflow-hidden rounded-3xl border border-white/10 bg-[#11141c] p-0 text-white shadow-2xl sm:max-w-lg">
          <DialogHeader className="border-b border-white/[0.07] bg-gradient-to-r from-blue-500/[0.09] via-violet-500/[0.06] to-transparent px-5 pb-4 pt-5 text-left">
            <div className="flex items-center gap-3 pr-8">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400/20 to-violet-500/20 text-blue-200 ring-1 ring-white/10">
                <Dumbbell size={21} />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-lg font-bold tracking-tight">
                  {editingExercise ? 'Editar exercício' : 'Novo exercício'}
                </DialogTitle>
                <DialogDescription className="mt-1 text-xs leading-relaxed text-gray-400">
                  Personalize sua biblioteca com os detalhes do movimento.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="min-h-0 space-y-5 overflow-y-auto px-5 pb-5 pt-4">
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-200">Demonstração visual</h3>
                <span className="rounded-full bg-white/[0.05] px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-gray-500">Opcional</span>
              </div>
              <label
                htmlFor="exercise-media-input"
                className="group flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-white/10 bg-gradient-to-r from-blue-500/[0.06] to-violet-500/[0.08] p-3 transition hover:border-blue-400/30 hover:from-blue-500/[0.1] hover:to-violet-500/[0.12]"
              >
                <span className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#0b0d12]">
                  {newExerciseMedia ? (
                    newExerciseMediaType.startsWith('video/') ? (
                      <video src={newExerciseMedia} poster={newExercisePoster || undefined} autoPlay loop muted playsInline controls={false} className="h-full w-full object-cover" />
                    ) : (
                      <img src={newExerciseMedia} alt="Prévia do exercício" className="h-full w-full object-cover" />
                    )
                  ) : (
                    <ImagePlus size={28} className="text-blue-300 transition group-hover:scale-110" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-gray-100">Imagem, GIF, WebP ou vídeo</span>
                  <span className="mt-1 block text-xs leading-relaxed text-gray-400">
                    Escolha uma demonstração para identificar o exercício rapidamente.
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1.5 text-xs font-medium text-blue-200 transition group-hover:bg-white/10">
                    <ImagePlus size={14} />
                    {isGeneratingPoster ? 'Preparando miniatura...' : newExerciseMedia ? 'Trocar mídia' : 'Escolher mídia'}
                  </span>
                </span>
                <input
                  id="exercise-media-input"
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleMediaUpload}
                  disabled={isGeneratingPoster}
                  className="hidden"
                  aria-label="Escolher imagem, GIF, WebP ou vídeo"
                />
              </label>
              <p className="text-[11px] text-gray-500">Armazenada neste dispositivo · até 10 MB</p>
              {newExerciseMedia && (
                <Button
                  type="button"
                  onClick={() => {
                    setNewExerciseMedia(null);
                    setNewExerciseMediaType('');
                    setNewExercisePoster(null);
                    posterRequestId.current += 1;
                    setIsGeneratingPoster(false);
                  }}
                  disabled={isGeneratingPoster}
                  variant="ghost"
                  size="sm"
                  className="h-7 px-0 text-xs text-gray-400 hover:text-red-300"
                >
                  Remover mídia
                </Button>
              )}
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-200">Informações do exercício</h3>
                <span className="text-[11px] text-gray-500">Nome obrigatório</span>
              </div>
              <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                <div>
                  <label htmlFor="exercise-name" className="mb-1.5 block text-xs font-medium text-gray-300">Nome</label>
                  <Input
                    id="exercise-name"
                    value={newExerciseName}
                    onChange={event => setNewExerciseName(event.target.value)}
                    placeholder="Ex.: Supino reto"
                    className="h-11 rounded-xl border-white/10 bg-[#0c0e13] text-sm placeholder:text-gray-600 focus-visible:border-blue-400/50"
                    data-testid="new-exercise-name-input"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="exercise-primary-muscle" className="mb-1.5 block text-xs font-medium text-gray-300">Grupo muscular principal</label>
                    <Input
                      id="exercise-primary-muscle"
                      value={newExerciseMuscleGroup}
                      onChange={event => setNewExerciseMuscleGroup(event.target.value)}
                      placeholder="Ex.: Peito"
                      className="h-11 rounded-xl border-white/10 bg-[#0c0e13] text-sm placeholder:text-gray-600 focus-visible:border-blue-400/50"
                    />
                  </div>
                  <div>
                    <label htmlFor="exercise-secondary-muscle" className="mb-1.5 block text-xs font-medium text-gray-300">Grupo secundário</label>
                    <Input
                      id="exercise-secondary-muscle"
                      value={newExerciseSecondaryMuscleGroup}
                      onChange={event => setNewExerciseSecondaryMuscleGroup(event.target.value)}
                      placeholder="Ex.: Tríceps"
                      className="h-11 rounded-xl border-white/10 bg-[#0c0e13] text-sm placeholder:text-gray-600 focus-visible:border-blue-400/50"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="exercise-equipment" className="mb-1.5 block text-xs font-medium text-gray-300">Equipamento</label>
                  <Input
                    id="exercise-equipment"
                    value={newExerciseEquipment}
                    onChange={event => setNewExerciseEquipment(event.target.value)}
                    placeholder="Ex.: Barra e banco"
                    className="h-11 rounded-xl border-white/10 bg-[#0c0e13] text-sm placeholder:text-gray-600 focus-visible:border-blue-400/50"
                  />
                </div>
                <div>
                  <label htmlFor="exercise-custom-link" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-gray-300">
                    <Link2 size={13} className="text-blue-300" />
                    Link de referência
                    <span className="font-normal text-gray-500">· opcional</span>
                  </label>
                  <Input
                    id="exercise-custom-link"
                    type="url"
                    value={newExerciseLink}
                    onChange={event => setNewExerciseLink(event.target.value)}
                    placeholder="https://..."
                    className="h-11 rounded-xl border-white/10 bg-[#0c0e13] text-sm placeholder:text-gray-600 focus-visible:border-blue-400/50"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-200">Execução e objetivo</h3>
              <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                <div>
                    <label htmlFor="exercise-setup" className="mb-1.5 block text-xs font-medium text-gray-300">Como preparar</label>
                  <Textarea
                      id="exercise-setup"
                      value={newExerciseSetup}
                      onChange={event => setNewExerciseSetup(event.target.value)}
                      placeholder="Descreva a posição inicial e os ajustes do equipamento."
                    className="min-h-20 resize-y rounded-xl border-white/10 bg-[#0c0e13] text-sm placeholder:text-gray-600 focus-visible:border-blue-400/50"
                  />
                </div>
                <div>
                  <label htmlFor="exercise-instructions" className="mb-1.5 block text-xs font-medium text-gray-300">Como fazer</label>
                  <Textarea
                    id="exercise-instructions"
                    value={newExerciseInstructions}
                    onChange={event => setNewExerciseInstructions(event.target.value)}
                    placeholder="Explique a execução e os cuidados importantes."
                    className="min-h-24 resize-y rounded-xl border-white/10 bg-[#0c0e13] text-sm placeholder:text-gray-600 focus-visible:border-blue-400/50"
                  />
                </div>
              </div>
            </section>

            <div className="sticky bottom-0 -mx-5 flex gap-3 border-t border-white/[0.07] bg-[#11141c]/95 px-5 pb-1 pt-4 backdrop-blur-xl">
              {editingExercise?.id?.startsWith('exercise_') && (
                <Button
                  type="button"
                  onClick={deleteCustomExercise}
                  variant="ghost"
                  size="icon"
                  aria-label="Excluir exercício criado manualmente"
                  title="Excluir exercício"
                  className="h-11 w-11 shrink-0 rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300"
                >
                  <Trash2 size={17} />
                </Button>
              )}
              <Button
                onClick={() => setShowNewExercise(false)}
                variant="outline"
                className="h-11 flex-1 rounded-xl border-white/10 bg-white/[0.04] text-gray-300 hover:bg-white/[0.08] hover:text-white"
              >
                Cancelar
              </Button>
              <Button
                onClick={createExercise}
                disabled={isGeneratingPoster}
                className="h-11 flex-1 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:brightness-110"
                data-testid="create-exercise-button"
              >
                {isGeneratingPoster
                  ? 'Preparando miniatura...'
                  : editingExercise
                    ? 'Salvar alterações'
                    : (fromWorkout || fromRoutine)
                      ? 'Criar e adicionar'
                      : 'Criar exercício'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(pendingExercise)} onOpenChange={open => !open && setPendingExercise(null)}>
        <DialogContent className="max-w-sm border-white/10 bg-[#151820] text-white">
          <DialogHeader>
            <DialogTitle>Adicionar exercício</DialogTitle>
            <DialogDescription>
              Onde deseja adicionar {pendingExercise?.name}?
            </DialogDescription>
          </DialogHeader>
          <Button onClick={() => selectExercise(pendingExercise, 'workout')} className="bg-blue-500 hover:bg-blue-600">
            Apenas neste treino
          </Button>
          {activeWorkout?.routineId && (
            <Button variant="outline" onClick={() => selectExercise(pendingExercise, 'routine')}>
              Neste treino e na rotina
            </Button>
          )}
          <Button variant="ghost" onClick={() => setPendingExercise(null)}>Cancelar</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ExerciseLibrary;
