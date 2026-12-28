import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { Button } from '../components/ui/button';
import { buildRecordBenchmarks } from '../utils/workoutRecords';

const PersonalRecords = () => {
  const navigate = useNavigate();
  const { workouts } = useApp();
  const benchmarks = useMemo(() => buildRecordBenchmarks(workouts), [workouts]);
  const entries = [...benchmarks.exercises.values()].filter(item => item.load || item.volume || item.reps.size)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const kg = value => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`;
  return <div className="min-h-screen bg-[#090a0e] pb-8 text-white">
    <header className="sticky top-0 z-10 border-b border-white/10 bg-[#090a0e]/95">
      <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Voltar"><ArrowLeft size={21} /></Button>
        <h1 className="font-semibold">Recordes pessoais</h1>
      </div>
    </header>
    <main className="mx-auto max-w-md space-y-3 px-4 pt-4">
      <section className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4">
        <h2 className="flex items-center gap-2 font-semibold text-amber-300"><Trophy size={19} /> Maior volume de treino</h2>
        <p className="mt-2 text-xl font-bold">{kg(benchmarks.workoutVolume)}</p>
      </section>
      {!entries.length && <p className="text-sm text-gray-400">Conclua séries com carga para acompanhar seus recordes.</p>}
      {entries.map(item => <section key={item.name} className="rounded-2xl border border-white/10 bg-[#151820] p-4">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><Trophy size={16} className="text-amber-300" />{item.name}</h2>
        <dl className="space-y-1.5 text-sm">
          {[['Maior carga', item.load], ['Maior volume no treino', item.volume], ['1RM estimado', item.estimated1RM]]
            .filter(([, value]) => value > 0).map(([label, value]) => <div key={label} className="flex justify-between gap-2">
              <dt className="text-gray-400">{label}</dt><dd>{kg(Math.round(value * 10) / 10)}</dd>
            </div>)}
          {[...item.reps.entries()].sort((a, b) => Number(b[0]) - Number(a[0])).map(([load, reps]) =>
            <div key={load} className="flex justify-between gap-2"><dt className="text-gray-400">Repetições · {kg(Number(load))}</dt><dd>{reps}</dd></div>)}
        </dl>
      </section>)}
      <p className="text-xs text-gray-500">Volume é carga × repetições nas séries concluídas. O 1RM é estimado pela fórmula de Epley para séries de até 10 repetições.</p>
    </main>
  </div>;
};

export default PersonalRecords;
