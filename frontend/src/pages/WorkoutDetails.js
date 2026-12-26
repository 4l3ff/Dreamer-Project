import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { ArrowLeft, Clock, Flame, Dumbbell, Trash2, TrendingUp } from 'lucide-react';
import { Button } from '../components/ui/button';
import { formatDuration, formatDate } from '../utils/calculations';
import { deleteItem, getItem } from '../utils/db';
import { toast } from 'sonner';

const WorkoutDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { refreshData } = useApp();
  const [workout, setWorkout] = useState(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="min-h-screen bg-[#090a0e] pb-8 text-white">
      {/* Header */}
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

      {/* Content */}
      <div className="max-w-md mx-auto px-4 pt-5">
        {/* Workout Info */}
        <div className="mb-6 rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#1a1e29] to-[#12151b] p-5">
          <span className="mb-3 inline-flex rounded-full bg-blue-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-300">
            Treino concluído
          </span>
          <h2 className="mb-1 text-2xl font-bold tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            {workout.name}
          </h2>
          <p className="mb-4 text-sm text-gray-500">
            {formatDate(workout.date)}
            <span className="mx-1.5 text-gray-700">·</span>
            Registrado às{' '}
            {new Date(workout.completedAt || workout.date).toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-white/[0.04] bg-black/20 p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <Clock size={16} className="text-purple-400" />
                <span className="text-xs text-gray-500">Duração</span>
              </div>
              <p className="text-xl font-bold">{formatDuration(workout.duration)}</p>
            </div>

            <div className="rounded-2xl border border-white/[0.04] bg-black/20 p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <Flame size={16} className="text-orange-400" />
                <span className="text-xs text-gray-500">Calorias</span>
              </div>
              <p className="text-xl font-bold">{workout.calories}</p>
            </div>

            <div className="rounded-2xl border border-white/[0.04] bg-black/20 p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <Dumbbell size={16} className="text-blue-400" />
                <span className="text-xs text-gray-500">Exercícios</span>
              </div>
              <p className="text-xl font-bold">{workout.exerciseCount}</p>
            </div>

            <div className="rounded-2xl border border-white/[0.04] bg-black/20 p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <TrendingUp size={16} className="text-green-400" />
                <span className="text-xs text-gray-500">Volume</span>
              </div>
              <p className="text-xl font-bold">{workout.volume} kg</p>
            </div>
          </div>
        </div>

        {/* Exercises */}
        <div>
          <h3 className="mb-3 text-lg font-bold">Exercícios realizados</h3>
          <div className="space-y-3">
            {workout.exercises && workout.exercises.map((exercise, index) => (
              <div
                key={index}
                className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#171a21] to-[#121419] p-4"
              >
                <h4 className="font-semibold mb-3">{exercise.name}</h4>
                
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
        </div>
      </div>
    </div>
  );
};

export default WorkoutDetails;
