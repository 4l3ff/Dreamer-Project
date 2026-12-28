import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { ArrowLeft, Clock, Flame, Dumbbell, Trash2, TrendingUp, Maximize2, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { formatDuration, formatDate } from '../utils/calculations';
import { deleteItem, getItem } from '../utils/db';
import { toast } from 'sonner';
import RecordBadges from '../components/RecordBadges';
import { getSavedWorkoutRecords, exerciseRecordKey } from '../utils/workoutRecords';

const WorkoutDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { refreshData, workouts } = useApp();
  const [workout, setWorkout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [printMode, setPrintMode] = useState(false);

  useEffect(() => {
    let isActive = true;
    const loadWorkout = async () => {
      setLoading(true);
      try {
        const workoutData = await getItem('workouts', id);
        if (isActive) setWorkout(workoutData || null);
      } catch (error) {
        console.error('Error loading workout:', error);
        if (isActive) setWorkout(null);
      } finally {
        if (isActive) setLoading(false);
      }
    };
    loadWorkout();
    return () => {
      isActive = false;
    };
  }, [id]);

  const deleteWorkout = async () => {
    if (!window.confirm('Excluir permanentemente este registro de treino? Esta ação não pode ser desfeita.')) return;
    try {
      await deleteItem('workouts', id);
      await refreshData();
      toast.success('Registro de treino excluído');
      navigate('/', { replace: true });
    } catch (error) {
      console.error('Error deleting workout:', error);
      toast.error('Não foi possível excluir o registro');
    }
  };

  if (loading || !workout) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090a0e] px-5 text-white">
        <p className="mb-4 text-gray-400">
          {loading ? 'Carregando treino...' : 'Este treino não foi encontrado.'}
        </p>
        {!loading && <Button onClick={() => navigate('/')} className="rounded-xl bg-blue-500 hover:bg-blue-400">Voltar ao início</Button>}
      </div>
    );
  }

  const records = getSavedWorkoutRecords(workout, workouts);
  return (
    <div className="min-h-screen bg-[#090a0e] pb-8 text-white">
      {!printMode && (
      <div className="sticky top-0 z-10 border-b border-white/[0.06] bg-[#090a0e]/95 backdrop-blur-xl">
        <div className="max-w-md mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              onClick={() => navigate('/')}
              variant="ghost"
              size="icon"
              data-testid="back-button"
            >
              <ArrowLeft size={24} />
            </Button>
            <h1 className="text-lg font-bold tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Resumo do treino
            </h1>
            <Button
              onClick={deleteWorkout}
              variant="ghost"
              size="icon"
              aria-label="Excluir registro de treino permanentemente"
              title="Excluir registro"
              className="text-red-400 hover:bg-red-500/10 hover:text-red-300"
            >
              <Trash2 size={19} />
            </Button>
          </div>
        </div>
      </div>
      )}

      {/* Content */}
      <div className={`max-w-md mx-auto px-4 ${printMode ? 'pt-4' : 'pt-5'}`}>
        <div className="relative mb-5 overflow-hidden rounded-[2rem] border border-blue-400/20 bg-gradient-to-br from-[#1c3455] via-[#142238] to-[#111722] p-5 shadow-xl shadow-black/20">
          <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-20 h-48 w-48 rounded-full border-[28px] border-blue-400/[0.07]" />
          <div className="relative">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <img src="/dreamerlogo.png" alt="" className="h-9 w-9 rounded-xl object-contain" />
                <span className="text-sm font-bold tracking-[0.12em] text-blue-100">DREAMER</span>
              </div>
              <span className="rounded-full border border-blue-300/20 bg-blue-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-200">Concluído</span>
            </div>
            <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-blue-300">Registro de treino</p>
            <h2 className="break-words text-3xl font-bold leading-tight tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{workout.name}</h2>
            <p className="mt-1 text-sm text-blue-100/65">{formatDate(workout.date)}</p>
            {records.length > 0 && <div className="mt-3"><RecordBadges records={records} /></div>}
            <div className="mt-5 grid grid-cols-2 gap-2">
              {[
                { icon: TrendingUp, label: 'Volume', value: `${Number(workout.volume || 0).toLocaleString('pt-BR')} kg` },
                { icon: Clock, label: 'Duração', value: formatDuration(workout.duration || 0) },
                { icon: Dumbbell, label: 'Exercícios', value: workout.exerciseCount ?? workout.exercises?.length ?? 0 },
                { icon: Flame, label: 'Calorias estimadas', value: `${workout.calories || 0} kcal` },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-black/15 p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-blue-300">
                    <Icon size={14} />
                    <span className="text-[11px] text-blue-100/70">{label}</span>
                  </div>
                  <p className="text-lg font-bold tabular-nums">{value}</p>
                </div>
              ))}
            </div>
            {printMode && (workout.exercises || []).length > 0 && (
              <div className="mt-5 border-t border-blue-300/15 pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-300">Exercícios</p>
                <div className="space-y-1.5">
                  {workout.exercises.map((exercise, index) => (
                    <div key={index} className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 text-blue-50">{exercise.name}</span>
                      <RecordBadges compact records={records.filter(record => record.exerciseKey === exerciseRecordKey(exercise))} />
                      <span className="shrink-0 text-xs text-blue-200/70">{(exercise.sets || []).length} séries</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-200/55">
              <span className="h-px flex-1 bg-blue-300/20" /> Dreamer <span className="h-px flex-1 bg-blue-300/20" />
            </div>
          </div>
        </div>
        {!printMode && (
          <button onClick={() => setPrintMode(true)}
            className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl border border-blue-400/20 bg-blue-500/10 px-4 py-3 text-sm font-semibold text-blue-300">
            <Maximize2 size={16} /> Preparar para print
          </button>
        )}
        {printMode && (
          <button onClick={() => setPrintMode(false)} aria-label="Sair do modo print"
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-3 text-sm text-gray-200">
            <X size={16} /> Sair do modo print
          </button>
        )}
        {!printMode && <div>
          <h3 className="mb-3 text-lg font-bold">Exercícios realizados</h3>
          <div className="space-y-3">
            {workout.exercises && workout.exercises.map((exercise, index) => (
              <div
                key={index}
                className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#171a21] to-[#121419] p-4"
              >
                <h4 className="font-semibold mb-3">{exercise.name}</h4>
                <RecordBadges records={records.filter(record => record.exerciseKey === exerciseRecordKey(exercise))} />
                
                {exercise.sets && exercise.sets.length > 0 && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2 border-b border-white/[0.06] pb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                      <div>Série</div>
                      <div className="text-center">KG</div>
                      <div className="text-center">REPS</div>
                    </div>
                    
                    {exercise.sets.map((set, setIndex) => (
                      <div key={setIndex} className="grid grid-cols-3 gap-2 rounded-lg py-1.5 text-sm">
                        <div className="text-gray-400">{setIndex + 1}</div>
                        <div className="text-center font-semibold">{set.weight}</div>
                        <div className="text-center font-semibold">{set.reps}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>}
      </div>
    </div>
  );
};

export default WorkoutDetails;
