import React, { useMemo } from 'react';
import { useApp } from '../contexts/AppContext';
import { useNavigate } from 'react-router-dom';
import { Settings, Plus, Edit, TrendingUp, Clock, Dumbbell, Activity, Trophy, ChevronRight } from 'lucide-react';
import BottomNav from '../components/BottomNav';
import { Button } from '../components/ui/button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';
import { formatDate } from '../utils/calculations';

const PROGRESS_PERIODS = [
  { id: 'week', label: 'Semana', days: 7 },
  { id: 'month', label: 'Mês', days: 30 },
  { id: '3months', label: '3 meses', days: 90 },
  { id: '6months', label: '6 meses', days: 180 },
  { id: 'year', label: 'Ano', days: 365 },
  { id: 'all', label: 'Todo o período', days: null },
];

const PROGRESS_METRICS = [
  { id: 'volume', label: 'Volume', unit: 'kg' },
  { id: 'duration', label: 'Duração', unit: 'min' },
  { id: 'calories', label: 'Calorias estimadas', unit: 'kcal' },
  { id: 'sets', label: 'Séries concluídas', unit: 'séries' },
  { id: 'reps', label: 'Repetições', unit: 'reps' },
];

const ProgressPoint = ({ cx, cy, index, payload, selectedIndex, onSelect, metric }) => {
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
  const selected = index === selectedIndex;
  const value = Number(payload?.[metric.id] || 0).toLocaleString('pt-BR');
  const label = `${value} ${metric.unit}`;
  const labelX = cx > 100 ? cx - 7 : cx + 7;
  const labelY = Math.max(12, cy - 9);
  const select = event => {
    event.stopPropagation();
    onSelect(index);
  };
  return (
    <g role="button" tabIndex={0}
      aria-label={`${payload?.date}, ${metric.label} ${payload?.[metric.id]} ${metric.unit}`}
      onClick={select}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          select(event);
        }
      }} className="cursor-pointer">
      <circle cx={cx} cy={cy} r={13} fill="transparent" />
      {selected && <circle cx={cx} cy={cy} r={8} fill="#3b82f6" opacity={0.28} />}
      <circle cx={cx} cy={cy} r={selected ? 4.5 : 3.5} fill="#60a5fa" stroke="#17243b" strokeWidth={1.5} />
      {selected && <g pointerEvents="none">
        <text x={labelX} y={labelY} textAnchor={cx > 100 ? 'end' : 'start'}
          fill="#bfdbfe" stroke="#101319" strokeWidth={3} paintOrder="stroke" fontSize={11} fontWeight={600}>
          {label}
        </text>
      </g>}
    </g>
  );
};

const Profile = () => {
  const { userProfile, workouts, measurements } = useApp();
  const navigate = useNavigate();
  const [selectedPeriod, setSelectedPeriod] = React.useState('month');
  const [selectedMetric, setSelectedMetric] = React.useState('volume');
  const [selectedPoint, setSelectedPoint] = React.useState(null);
  const metric = PROGRESS_METRICS.find(item => item.id === selectedMetric) || PROGRESS_METRICS[0];

  const periodWorkouts = useMemo(() => {
    const period = PROGRESS_PERIODS.find(item => item.id === selectedPeriod) || PROGRESS_PERIODS[1];
    if (period.id === 'all') return workouts;
    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);
    if (period.id === 'week') {
      const weekday = startDate.getDay();
      const offset = userProfile?.preferences?.firstDayOfWeek === 'sunday'
        ? weekday
        : (weekday + 6) % 7;
      startDate.setDate(startDate.getDate() - offset);
    } else {
      startDate.setDate(startDate.getDate() - period.days);
    }
    return workouts.filter(workout => new Date(workout.date) >= startDate);
  }, [workouts, selectedPeriod, userProfile?.preferences?.firstDayOfWeek]);

  const stats = useMemo(() => {
    let totalMinutes = 0;
    let totalVolume = 0;
    
    periodWorkouts.forEach(workout => {
      totalMinutes += workout.duration || 0;
      totalVolume += workout.volume || 0;
    });
    
    return {
      workoutCount: periodWorkouts.length,
      totalMinutes,
      totalVolume,
    };
  }, [periodWorkouts]);

  const chartData = useMemo(() => {
    return [...periodWorkouts]
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .map(w => {
        const sets = (w.exercises || []).flatMap(exercise => exercise.sets || [])
          .filter(set => set.completed !== false);
        return {
          date: formatDate(w.date),
          volume: Number(w.volume) || 0,
          duration: Number(w.duration) || 0,
          calories: Number(w.calories) || 0,
          sets: sets.length,
          reps: sets.reduce((total, set) => total + (Number(set.reps) || 0), 0),
        };
      });
  }, [periodWorkouts]);

  const age = useMemo(() => {
    if (!userProfile?.birthDate) return null;
    const today = new Date();
    const birthDate = new Date(userProfile.birthDate);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }, [userProfile]);

  return (
    <div className="min-h-screen bg-[#090a0e] text-white pb-20">
      <div className="max-w-md mx-auto px-4 pt-7">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">Seu espaço</p>
            <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Perfil
            </h1>
          </div>
          <Button
            onClick={() => navigate('/configuracoes')}
            variant="ghost"
            size="icon"
            data-testid="settings-button"
          >
            <Settings size={24} />
          </Button>
        </div>

        {/* User Info */}
        <div className="mb-6 rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#1a1e29] to-[#12151b] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.18)]">
          <div className="mb-5 flex items-center gap-3.5">
          {userProfile?.photo ? (
            <img
              src={userProfile.photo}
              alt="Foto do perfil"
              className="h-16 w-16 shrink-0 rounded-2xl border border-white/10 object-cover shadow-lg shadow-blue-950/30"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-2xl font-bold shadow-lg shadow-blue-950/30">
              {userProfile?.name?.charAt(0) || 'U'}
            </div>
          )}
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-bold">{userProfile?.name || 'Usuário'}</h2>
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-400">
                <span>{userProfile?.weight || 70} kg</span>
                <span>{userProfile?.height || 170} cm</span>
                {age && <span>{age} anos</span>}
              </div>
            </div>
            <Button
              onClick={() => navigate('/perfil/editar')}
              variant="ghost"
              size="icon"
              data-testid="edit-profile-button"
            >
              <Edit size={20} />
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-4">
            <div className="rounded-xl bg-black/20 px-1 py-2 text-center">
              <div className="mb-1 flex items-center justify-center gap-1">
                <Dumbbell size={14} className="text-blue-400" />
                <p className="text-xl font-bold tabular-nums">{stats.workoutCount}</p>
              </div>
              <p className="text-xs text-gray-400">Treinos</p>
            </div>
            <div className="rounded-xl bg-black/20 px-1 py-2 text-center">
              <div className="mb-1 flex items-center justify-center gap-1">
                <Clock size={14} className="text-purple-400" />
                <p className="text-base font-bold tabular-nums">
                  {stats.totalMinutes >= 60
                    ? `${Math.floor(stats.totalMinutes / 60)}h ${stats.totalMinutes % 60}m`
                    : `${stats.totalMinutes}m`}
                </p>
              </div>
              <p className="text-xs text-gray-400">Duração</p>
            </div>
            <div className="rounded-xl bg-black/20 px-1 py-2 text-center">
              <div className="mb-1 flex items-center justify-center gap-1">
                <TrendingUp size={14} className="text-green-400" />
                <p className="text-xl font-bold tabular-nums">{stats.totalVolume}</p>
              </div>
              <p className="text-xs text-gray-400">kg Total</p>
            </div>
          </div>
        </div>

        <div className="mb-6 space-y-2">
          {[
            { path: '/perfil/recordes', icon: Trophy, title: 'Recordes pessoais', description: 'Cargas, volumes e 1RM estimado' },
            { path: '/perfil/metabolismo', icon: Activity, title: 'Dados metabólicos e nutricionais', description: 'Energia, nutrientes e medidas corporais' },
          ].map(({ path, icon: Icon, title, description }) => <button key={path} onClick={() => navigate(path)}
            className="flex w-full items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#151820] p-3 text-left">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300"><Icon size={19} /></span>
            <span className="min-w-0 flex-1"><strong className="block text-sm">{title}</strong>
              <span className="text-xs text-gray-400">{description}</span></span>
            <ChevronRight size={17} className="text-gray-500" />
          </button>)}
        </div>

        {/* Progress Chart */}
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Progresso</h3>
          <select
            value={selectedPeriod}
              onChange={event => { setSelectedPeriod(event.target.value); setSelectedPoint(null); }}
            aria-label="Período do progresso"
            className="h-9 max-w-40 rounded-xl border border-white/10 bg-[#14171e] px-3 text-xs font-medium text-gray-200 outline-none focus:border-blue-500"
          >
            {PROGRESS_PERIODS.map(period => (
              <option key={period.id} value={period.id} className="bg-[#14171e]">
                {period.label}
              </option>
            ))}
          </select>
        </div>
        <div className="mb-6 rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#171a21] to-[#121419] p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Métrica do gráfico</h3>
            <select
              value={selectedMetric}
              onChange={event => { setSelectedMetric(event.target.value); setSelectedPoint(null); }}
              aria-label="Métrica do gráfico"
              className="h-9 max-w-full rounded-xl border border-white/10 bg-[#14171e] px-3 text-xs font-medium text-gray-200 outline-none focus:border-blue-500"
            >
              {PROGRESS_METRICS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </div>
          {chartData.length > 0 ? (
            <>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData} onClick={state => {
                const index = Number(state?.activeTooltipIndex);
                if (state?.activeTooltipIndex != null && Number.isInteger(index) && chartData[index]) setSelectedPoint(index);
              }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" stroke="#666" angle={-35} textAnchor="end" height={60}
                  interval={Math.max(0, Math.ceil(chartData.length / 6) - 1)} style={{ fontSize: '10px' }} />
                <YAxis stroke="#666" style={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey={metric.id} name={metric.label} stroke="#3b82f6" strokeWidth={2}
                  activeDot={false}
                  dot={<ProgressPoint metric={metric} selectedIndex={selectedPoint} onSelect={setSelectedPoint} />}
                />
              </LineChart>
            </ResponsiveContainer>
            </>
          ) : (
            <p className="py-6 text-center text-sm text-gray-500">Nenhum treino neste período.</p>
          )}
        </div>

        {/* Body Measurements */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold">Medições corporais</h3>
            <Button
              onClick={() => navigate('/medicoes/nova')}
              data-testid="add-measurement-button"
              className="h-9 rounded-xl bg-blue-500/10 text-blue-300 hover:bg-blue-500/20"
              size="sm"
            >
              <Plus size={16} className="mr-1" />
              Adicionar
            </Button>
          </div>

          {measurements.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/10 bg-[#13161c] px-6 py-8 text-center">
              <TrendingUp size={36} className="mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400">Nenhuma medição registrada</p>
              <p className="text-sm text-gray-500 mt-2">Comece a acompanhar suas medidas</p>
            </div>
          ) : (
            <div className="space-y-3">
              {measurements.map((measurement) => (
                <div
                  key={measurement.id}
                  onClick={() => navigate(`/medicoes/${measurement.id}`)}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#171a21] to-[#121419] px-4 py-3 transition-all hover:border-white/15 cursor-pointer"
                >
                  <span className="min-w-0 truncate text-sm text-gray-400">
                    {formatDate(measurement.date)}
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {measurement.weight === null || measurement.weight === undefined || measurement.weight === ''
                      ? '—'
                      : `${Number(measurement.weight).toFixed(2)} kg`}
                  </span>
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

export default Profile;
