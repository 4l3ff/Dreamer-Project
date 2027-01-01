import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Clipboard, Pencil, Ruler, Activity, Utensils } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { updateItem } from '../utils/db';
import { formatDate } from '../utils/calculations';
import { ACTIVITY_LEVELS, ADJUSTMENT_LEVELS, calculateMetabolicProfile, nutritionSettingsFor, latestMeasurement, macroDistribution } from '../utils/metabolicProfile';
import { makeMetabolicReport } from '../utils/metabolicReport';
import { toast } from 'sonner';

const fields = [
  ['weight', 'Peso', 'kg'], ['bodyFat', 'Gordura corporal', '%'], ['neck', 'Pescoço', 'cm'],
  ['shoulder', 'Ombro', 'cm'], ['chest', 'Peito', 'cm'], ['waist', 'Cintura', 'cm'],
  ['abdomen', 'Abdômen', 'cm'], ['hips', 'Quadril', 'cm'], ['arm', 'Braço', 'cm'],
  ['biceps', 'Bíceps', 'cm'], ['forearm', 'Antebraço', 'cm'], ['leg', 'Perna', 'cm'],
  ['thigh', 'Coxa', 'cm'], ['calf', 'Panturrilha', 'cm'],
];
const format = (value, unit) => value == null ? '—'
  : `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${unit}`;

const activityHelp = {
  sedentary: 'Pouco movimento no dia e pouco ou nenhum exercício.',
  light: 'Alguma caminhada ou exercício leve em poucos dias da semana.',
  moderate: 'Movimento frequente ou treinos moderados em vários dias.',
  high: 'Treinos intensos frequentes ou trabalho fisicamente exigente.',
  veryHigh: 'Rotina muito exigente, com atividade intensa e prolongada.',
};

const Help = ({ title = 'Entenda este cálculo', children }) => <details className="mt-3 rounded-xl bg-white/[0.04] px-3 py-2 text-sm text-gray-300">
  <summary className="cursor-pointer font-medium text-blue-300">{title}</summary>
  <div className="mt-2 space-y-2 leading-relaxed">{children}</div>
</details>;

const MetabolicProfile = () => {
  const navigate = useNavigate();
  const { userProfile, measurements, refreshData } = useApp();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => nutritionSettingsFor(userProfile?.nutritionSettings));
  const model = useMemo(() => calculateMetabolicProfile(userProfile, measurements), [userProfile, measurements]);
  const physical = fields.flatMap(([key, label, unit]) => {
    const record = latestMeasurement(measurements, key);
    return record ? [{ label, value: format(record[key], unit), date: formatDate(record.date) }] : [];
  });
  const sex = userProfile?.sex === 'male' ? 'Masculino' : userProfile?.sex === 'female' ? 'Feminino' : 'Não informado';
  const energy = [
    ['Gasto em repouso (TMB est.)', format(model.resting, 'kcal/dia')],
    ['Gasto energético total (TDEE)', format(model.tdee, 'kcal/dia')],
    ['Meta calórica diária', format(model.goal, 'kcal/dia')],
    ['Ajuste sobre o gasto', model.goal == null ? '—' : format(model.adjustment, 'kcal/dia')],
  ];
  const nutrients = [
    ['Proteínas', format(model.protein, 'g/dia')], ['Carboidratos', format(model.carbs, 'g/dia')],
    ['Gorduras', format(model.fat, 'g/dia')], ['Fibras', format(model.fiber, 'g/dia')],
    ['Água total', format(model.water, 'L/dia')],
  ];
  const body = [['Idade', model.age == null ? 'Não informada' : format(model.age, 'anos')],
    ['Sexo para a equação', sex], ['Altura', format(model.height, 'cm')],
    ['IMC', format(model.bmi, 'kg/m²')]];
  const update = (key, value) => setDraft(current => ({ ...current, [key]: value }));
  const distribution = macroDistribution(draft);
  const save = async () => {
    const macros = ['protein', 'carbs', 'fat'].map(key => Number(draft[key]));
    if (!ACTIVITY_LEVELS.some(item => item.id === draft.activity)
      || macros.some(value => !Number.isFinite(value) || value <= 0)
      || Math.abs(macros.reduce((a, b) => a + b, 0) - 100) > 0.001
      || (draft.goal !== 'maintain' && (draft.intensity === 'custom'
        ? !(Number.isFinite(Number(draft.adjustment)) && Number(draft.adjustment) > 0)
        : !ADJUSTMENT_LEVELS.some(level => level.id === draft.intensity && level.percent)))) {
      toast.error('Selecione a atividade, confira o ajuste e distribua 100% entre os macronutrientes.');
      return;
    }
    const next = { ...draft, adjustment: Number(draft.adjustment) || 0,
      protein: macros[0], carbs: macros[1], fat: macros[2] };
    const preview = calculateMetabolicProfile({ ...userProfile, nutritionSettings: next }, measurements);
    if (preview.tdee && !preview.goal) { toast.error('A meta calórica precisa ser positiva.'); return; }
    try {
      await updateItem('userProfile', { ...userProfile, id: userProfile?.id || 'main', nutritionSettings: next });
      await refreshData();
      setEditing(false);
      toast.success('Preferências nutricionais salvas');
    } catch (error) {
      console.error('Erro ao salvar preferências nutricionais:', error);
      toast.error('Não foi possível salvar');
    }
  };
  const copy = async () => {
    const report = makeMetabolicReport([
      { title: 'Dados físicos', emoji: '📏', rows: body },
      { title: 'Medições', emoji: '📐', rows: physical.map(row => [row.label, `${row.value} (${row.date})`]) },
      { title: 'Energia diária', emoji: '🔥', rows: energy },
      { title: 'Configuração', emoji: '🎯', rows: [
        ['Atividade', ACTIVITY_LEVELS.find(item => item.id === model.settings.activity)?.label || 'Não informada'],
        ['Objetivo', { maintain: 'Manutenção', deficit: 'Déficit', surplus: 'Superávit' }[model.settings.goal] || 'Não informado'],
        ['Distribuição P / C / G', `${model.settings.protein}% / ${model.settings.carbs}% / ${model.settings.fat}%`],
      ] },
      { title: 'Referências nutricionais', emoji: '🥗', rows: nutrients },
    ]);
    try {
      let copied = false;
      if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        try {
          await navigator.clipboard.write([new ClipboardItem({
            'text/plain': new Blob([report.text], { type: 'text/plain' }),
            'text/html': new Blob([report.html], { type: 'text/html' }),
          })]);
          copied = true;
        } catch { /* O navegador pode aceitar apenas texto. */ }
      }
      if (!copied && navigator.clipboard?.writeText) {
        try { await navigator.clipboard.writeText(report.text); copied = true; } catch { /* Tenta a cópia local. */ }
      }
      if (!copied) {
        const field = document.createElement('textarea');
        field.value = report.text;
        document.body.appendChild(field);
        field.select();
        copied = document.execCommand('copy');
        field.remove();
        if (!copied) throw new Error('Área de transferência indisponível');
      }
      toast.success('Resumo copiado');
    } catch { toast.error('Não foi possível copiar o resumo'); }
  };
  const section = (title, Icon, rows) => <section className="rounded-2xl border border-white/10 bg-[#151820] p-4">
    <h2 className="mb-3 flex items-center gap-2 font-semibold text-blue-200"><Icon size={18} />{title}</h2>
    <dl className="space-y-2">{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-3 text-sm">
      <dt className="text-gray-400">{label}</dt><dd className="text-right font-medium text-white">{value}</dd>
    </div>)}</dl>
  </section>;

  return <div className="min-h-screen bg-[#090a0e] pb-8 text-white">
    <header className="sticky top-0 z-10 border-b border-white/10 bg-[#090a0e]/95">
      <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Voltar"><ArrowLeft size={21} /></Button>
        <h1 className="flex-1 font-semibold">Dados metabólicos e nutricionais</h1>
      </div>
    </header>
    <main className="mx-auto max-w-md space-y-4 px-4 pt-4">
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={() => navigate('/perfil/editar')}><Pencil size={15} /> Editar perfil</Button>
        <Button variant="outline" className="flex-1" onClick={() => navigate('/medicoes/nova')}><Ruler size={15} /> Nova medição</Button>
      </div>
      {section('Dados físicos', Ruler, body)}
      <Help title="O que preciso preencher?">
        <p>No perfil, informe data de nascimento, altura em centímetros e o sexo usado pela equação. Em Nova medição, registre seu peso em kg. O painel usa o registro mais recente de cada medida.</p>
        <p>O IMC é o peso dividido pela altura em metros ao quadrado. Ele não distingue músculos de gordura e não avalia a saúde sozinho.</p>
      </Help>
      <section className="rounded-2xl border border-white/10 bg-[#151820] p-4">
        <h2 className="mb-3 font-semibold text-blue-200">Medidas antropométricas</h2>
        {physical.length ? <dl className="space-y-2">{physical.map(item => <div key={item.label} className="flex justify-between gap-3 text-sm">
          <dt className="text-gray-400">{item.label} <span className="text-xs text-gray-500">· {item.date}</span></dt>
          <dd>{item.value}</dd>
        </div>)}</dl> : <p className="text-sm text-gray-400">Registre uma medição corporal para preencher seus dados.</p>}
      </section>
      {section('Energia', Activity, energy)}
      <Help title="Entenda TMB, gasto e meta calórica">
        <p><strong>Gasto em repouso</strong> indica a energia usada pelo corpo em repouso. A equação de Mifflin–St. Jeor estima esse gasto com peso, altura, idade e sexo. A TMB é medida em condições mais rigorosas.</p>
        <p><strong>TDEE</strong> estima o gasto total do dia ao multiplicar o gasto em repouso por um fator de atividade. Considere também trabalho, deslocamentos e tarefas habituais.</p>
        <p><strong>Manutenção</strong> usa o TDEE como meta. Déficit reduz a meta e superávit aumenta. Os níveis leve e moderado são exemplos de ajuste percentual sobre o TDEE, sem classificação clínica universal.</p>
      </Help>
      {!model.resting && <p className="text-sm text-amber-300">Para estimar a energia, informe idade adulta, sexo, altura e uma medição de peso.</p>}
      {!model.tdee && <p className="text-sm text-gray-400">Selecione seu nível de atividade para estimar o gasto diário.</p>}
      {model.goal && model.resting && model.goal < model.resting &&
        <p className="text-sm text-amber-300">A meta está abaixo do gasto em repouso. Revise com um nutricionista.</p>}
      {section('Referências nutricionais', Utensils, nutrients)}
      <Help title="Para que servem esses nutrientes?">
        <p><strong>Proteínas</strong> participam da manutenção dos tecidos. <strong>Carboidratos</strong> e <strong>gorduras</strong> fornecem energia e cumprem outras funções no organismo.</p>
        <p>Os gramas de cada macro vêm da porcentagem da meta calórica, usando aproximadamente 4 kcal/g para proteínas e carboidratos e 9 kcal/g para gorduras.</p>
        <p><strong>Fibras</strong> ajudam no funcionamento intestinal. A referência exibida usa 14 g por 1.000 kcal. <strong>Água total</strong> inclui água dos alimentos e das bebidas e varia com clima, exercício e saúde.</p>
      </Help>
      <p className="text-xs leading-relaxed text-gray-400">Estimativas para adultos. A distribuição de macronutrientes é ajustável. Água total inclui alimentos e bebidas. Necessidades individuais podem variar, especialmente na gestação, lactação e em condições de saúde. Consulte um nutricionista.</p>
      {!editing ? <Button className="w-full bg-blue-500" onClick={() => {
        setDraft(nutritionSettingsFor(userProfile?.nutritionSettings)); setEditing(true);
      }}><Pencil size={16} /> Configurar estimativas</Button> : (
        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#151820] p-4">
          <h2 className="font-semibold">Configurar estimativas</h2>
          <label className="block text-sm text-gray-300">Atividade habitual
            <select value={draft.activity} onChange={e => update('activity', e.target.value)} className="mt-1 h-11 w-full rounded-lg bg-[#0d0f13] px-2">
              <option value="">Selecione</option>
              {ACTIVITY_LEVELS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <p className="text-xs leading-relaxed text-gray-400">{activityHelp[draft.activity] || 'Escolha a opção que mais se parece com sua semana inteira, incluindo o movimento fora dos treinos.'}</p>
          <label className="block text-sm text-gray-300">Objetivo
            <select value={draft.goal} onChange={e => update('goal', e.target.value)} className="mt-1 h-11 w-full rounded-lg bg-[#0d0f13] px-2">
              <option value="maintain">Manutenção</option><option value="deficit">Déficit</option><option value="surplus">Superávit</option>
            </select>
          </label>
          {draft.goal !== 'maintain' && <label className="block text-sm text-gray-300">Intensidade do ajuste
            <select value={draft.intensity} onChange={e => update('intensity', e.target.value)} className="mt-1 h-11 w-full rounded-lg bg-[#0d0f13] px-2">
              {ADJUSTMENT_LEVELS.map(level => <option key={level.id} value={level.id}>{level.label}{level.percent ? ` · ${level.percent}% do TDEE` : ''}</option>)}
            </select>
          </label>}
          {draft.goal !== 'maintain' && draft.intensity === 'custom' && <label className="block text-sm text-gray-300">Ajuste diário em kcal
            <Input type="number" min="1" value={draft.adjustment} onChange={e => update('adjustment', e.target.value)} />
          </label>}
          {draft.goal !== 'maintain' && <p className="text-xs text-gray-400">O ajuste é subtraído do gasto diário no déficit e somado no superávit. Combine a meta com um nutricionista.</p>}
          <p className="text-xs text-gray-400">Distribuição dos macronutrientes em % da meta. A soma deve ser 100%.</p>
          <div className="grid grid-cols-3 gap-2">{[['protein', 'Proteínas'], ['carbs', 'Carbos'], ['fat', 'Gorduras']].map(([key, label]) =>
            <label key={key} className="text-xs text-gray-300">{label}
              <Input type="number" min="1" max="100" value={draft[key]} onChange={e => update(key, e.target.value)} />
            </label>)}</div>
          <p className={`text-right text-xs tabular-nums ${Math.abs(distribution.remaining) < 0.001 ? 'text-green-300' : 'text-amber-300'}`}>
            Total {format(distribution.total, '%')} · {Math.abs(distribution.remaining) < 0.001 ? 'Completo' : distribution.remaining > 0 ? `Faltam ${format(distribution.remaining, '%')}` : `Excedeu ${format(-distribution.remaining, '%')}`}
          </p>
          <div className="flex gap-2"><Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
            <Button className="flex-1 bg-blue-500" onClick={save}>Salvar</Button></div>
        </section>
      )}
      <Button variant="outline" className="w-full" onClick={copy}><Clipboard size={16} /> Copiar resumo para consulta</Button>
      <p className="text-xs leading-relaxed text-gray-500">
        Método de repouso <a className="text-blue-300 underline" href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noreferrer">Mifflin–St. Jeor</a>.
        {' '}O TDEE usa um fator aproximado de atividade. Fibras e água seguem referências das
        {' '}<a className="text-blue-300 underline" href="https://www.nationalacademies.org/read/10925/chapter/25" target="_blank" rel="noreferrer">National Academies</a>.
        {' '}<a className="text-blue-300 underline" href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html" target="_blank" rel="noreferrer">Referências de macronutrientes</a>.
      </p>
    </main>
  </div>;
};

export default MetabolicProfile;
