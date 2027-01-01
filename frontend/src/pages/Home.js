import React, { useMemo, useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { useNavigate } from 'react-router-dom';
import { calculateCalories, formatDuration, formatDate } from '../utils/calculations';
import { Flame, Clock, Dumbbell, TrendingUp } from 'lucide-react';
import BottomNav from '../components/BottomNav';
import { Button } from '../components/ui/button';
import RecordBadges from '../components/RecordBadges';
import { buildWorkoutRecordIndex } from '../utils/workoutRecords';

const Home = () => {
  const { workouts, userProfile } = useApp();
  const recordIndex = useMemo(() => buildWorkoutRecordIndex(workouts), [workouts]);
  const navigate = useNavigate();
  const [selectedPeriod, setSelectedPeriod] = useState('7dias');

  const periods = [
    { id: '7dias', label: 'Semana', days: 7 },
    { id: '30dias', label: '30 dias', days: 30 },
    { id: '3meses', label: '3 meses', days: 90 },
    { id: '6meses', label: '6 meses', days: 180 },
    { id: '12meses', label: '12 meses', days: 365 },
  ];

  const currentPeriod = periods.find(p => p.id === selectedPeriod) || periods[0];

  const periodStats = useMemo(() => {
    const daysAgo = new Date();
    daysAgo.setHours(0, 0, 0, 0);
    if (currentPeriod.id === '7dias') {
      const weekday = daysAgo.getDay();
      const offset = userProfile?.preferences?.firstDayOfWeek === 'sunday'
        ? weekday
        : (weekday + 6) % 7;
      daysAgo.setDate(daysAgo.getDate() - offset);
    } else {
      daysAgo.setDate(daysAgo.getDate() - currentPeriod.days);
    }

    const recentWorkouts = workouts.filter(w => new Date(w.date) >= daysAgo);
    
    let totalMinutes = 0;
    let totalCalories = 0;
    let totalVolume = 0;
    
    recentWorkouts.forEach(workout => {
      totalMinutes += workout.duration || 0;
      totalCalories += workout.calories || 0;
      totalVolume += workout.volume || 0;
    });
    
    return {
      workoutCount: recentWorkouts.length,
      totalMinutes,
      totalCalories,
      totalVolume,
    };
  }, [workouts, currentPeriod, userProfile?.preferences?.firstDayOfWeek]);

  return (
    <div className="min-h-screen bg-[#090a0e] text-white pb-20">
      <div className="max-w-md mx-auto px-4 pt-7">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">Dreamer · Seu painel</p>
            <span aria-hidden="true" className="whitespace-pre rounded-full border border-blue-400/15 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-200">{'ᕙ(  •̀ ᗜ •́  )ᕗ'}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Olá, {userProfile?.name || 'Usuário'}!
          </h1>
          <p className="text-sm text-gray-500">Acompanhe sua consistência e evolução</p>
        </div>

        {/* Period Stats */}
        <div className="mb-7 rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#191d27] via-[#151820] to-[#111319] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.18)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold">Resumo</h2>
              <p className="mt-0.5 text-xs text-gray-500">Seu desempenho no período</p>
            </div>
            <div className="relative">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="bg-blue-500/10 text-blue-300 px-3 py-2 rounded-xl text-xs font-semibold appearance-none cursor-pointer border border-blue-500/20 pr-8"
                style={{ minWidth: '120px' }}
              >
                {periods.map(period => (
                  <option key={period.id} value={period.id} className="bg-[#1a1a1b] text-white">
                    {period.label}
                  </option>
                ))}
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-blue-400">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2 4L6 8L10 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-white/[0.04] bg-[#0d0f14] p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/10"><Dumbbell size={15} className="text-blue-400" /></span>
                <span className="text-xs text-gray-500">Treinos</span>
              </div>
              <p className="text-2xl font-bold tabular-nums">{periodStats.workoutCount}</p>
            </div>

            <div className="rounded-2xl border border-white/[0.04] bg-[#0d0f14] p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/10"><Flame size={15} className="text-orange-400" /></span>
                <span className="text-xs text-gray-500">Calorias</span>
              </div>
              <p className="text-2xl font-bold tabular-nums">{periodStats.totalCalories}</p>
            </div>

            <div className="rounded-2xl border border-white/[0.04] bg-[#0d0f14] p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-500/10"><Clock size={15} className="text-purple-400" /></span>
                <span className="text-xs text-gray-500">Minutos</span>
              </div>
              <p className="text-2xl font-bold tabular-nums">{periodStats.totalMinutes}</p>
            </div>

            <div className="rounded-2xl border border-white/[0.04] bg-[#0d0f14] p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-green-500/10"><TrendingUp size={15} className="text-green-400" /></span>
                <span className="text-xs text-gray-500">Volume</span>
              </div>
              <p className="text-2xl font-bold tabular-nums">{periodStats.totalVolume} <span className="text-xs font-medium text-gray-500">kg</span></p>
            </div>
          </div>
        </div>

        {/* Workout History */}
        <div>
          <h2 className="mb-3 text-lg font-bold tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Histórico de Treinos
          </h2>

          {workouts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/10 bg-[#13161c] px-6 py-9 text-center">
              <Dumbbell size={38} className="mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400">Nenhum treino registrado ainda</p>
              <p className="text-sm text-gray-500 mt-2">Comece seu primeiro treino na aba Treino</p>
            </div>
          ) : (
            <div className="space-y-3">
              {workouts.map((workout) => (
                <div
                  key={workout.id}
                  onClick={() => navigate(`/treino/${workout.id}`)}
                  data-testid={`workout-card-${workout.id}`}
                  className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#171a21] to-[#121419] p-4 transition-all hover:border-white/15 cursor-pointer"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <h3 className="min-w-0 flex-1 truncate font-semibold">{workout.name}</h3>
                    <span className="shrink-0 text-xs text-gray-500">{formatDate(workout.date)}</span>
                  </div>

                  <div className="mb-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Clock size={14} />
                      {formatDuration(workout.duration)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Flame size={14} />
                      {workout.calories} cal
                    </span>
                    <span>{workout.exerciseCount} exercícios</span>
                  </div>

                  <div className="inline-flex items-center rounded-lg bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-300">
                    {workout.volume} kg volume
                  </div>
                  <div className="mt-1"><RecordBadges records={recordIndex.get(workout.id)} /></div>

                  {workout.exercises && workout.exercises.length > 0 && (
                    <div className="mt-3 text-sm text-gray-500">
                      {workout.exercises.slice(0, 3).map(ex => ex.name).join(', ')}
                      {workout.exercises.length > 3 && '...'}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Home;
