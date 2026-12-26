import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { ArrowLeft, Camera, ImagePlus, Pencil, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import DateScrollPicker from '../components/DateScrollPicker';
import { addItem, deleteItem, getItem, updateItem } from '../utils/db';
import { toast } from 'sonner';

const MEASUREMENT_GROUPS = [
  {
    title: 'Composição corporal',
    fields: [
      { key: 'weight', label: 'Peso corporal', unit: 'kg', step: '0.1' },
      { key: 'bodyFat', label: 'Gordura corporal', unit: '%', step: '0.1' },
    ],
  },
  {
    title: 'Tronco',
    fields: [
      { key: 'neck', label: 'Pescoço', unit: 'cm' },
      { key: 'shoulder', label: 'Ombro', unit: 'cm' },
      { key: 'chest', label: 'Peito', unit: 'cm' },
      { key: 'waist', label: 'Cintura', unit: 'cm' },
      { key: 'abdomen', label: 'Abdômen', unit: 'cm' },
      { key: 'hips', label: 'Quadril', unit: 'cm' },
    ],
  },
  {
    title: 'Braços e pernas',
    fields: [
      { key: 'arm', label: 'Braço', unit: 'cm' },
      { key: 'biceps', label: 'Bíceps', unit: 'cm' },
      { key: 'forearm', label: 'Antebraço', unit: 'cm' },
      { key: 'leg', label: 'Perna', unit: 'cm' },
      { key: 'thigh', label: 'Coxa', unit: 'cm' },
      { key: 'calf', label: 'Panturrilha', unit: 'cm' },
    ],
  },
];

const EMPTY_MEASUREMENTS = Object.fromEntries(
  MEASUREMENT_GROUPS.flatMap(group => group.fields.map(field => [field.key, '']))
);

const NewMeasurement = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { refreshData } = useApp();

  const [date, setDate] = useState(new Date());
  const [image, setImage] = useState(null);
  const [measurements, setMeasurements] = useState(EMPTY_MEASUREMENTS);
  const [existingMeasurement, setExistingMeasurement] = useState(null);
  const [isEditing, setIsEditing] = useState(!id);

  useEffect(() => {
    if (!id) return undefined;
    let isActive = true;

    const loadMeasurement = async () => {
      try {
        const record = await getItem('measurements', id);
        if (!record) {
          toast.error('Medição não encontrada');
          navigate('/perfil', { replace: true });
          return;
        }
        if (!isActive) return;
        setExistingMeasurement(record);
        setDate(new Date(record.date));
        setImage(record.image || null);
        setMeasurements(Object.fromEntries(
          Object.keys(EMPTY_MEASUREMENTS).map(key => [
            key,
            record[key] === null || record[key] === undefined ? '' : String(record[key]),
          ])
        ));
      } catch (error) {
        console.error('Error loading measurement:', error);
        if (isActive) toast.error('Não foi possível carregar a medição');
      }
    };
    loadMeasurement();
    return () => {
      isActive = false;
    };
  }, [id, navigate]);

  const updateMeasurement = (field, value) => {
    setMeasurements(previous => ({ ...previous, [field]: value }));
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Escolha uma imagem de até 10 MB');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result);
    reader.onerror = () => toast.error('Não foi possível ler essa imagem');
    reader.readAsDataURL(file);
  };

  const saveMeasurement = async () => {
    const hasData = Object.values(measurements).some(value => value !== '');
    if (!hasData) {
      toast.error('Preencha pelo menos uma medição');
      return;
    }
    if (id && !existingMeasurement) {
      toast.error('Aguarde o carregamento da medição antes de salvar');
      return;
    }

    const numericMeasurements = Object.fromEntries(
      Object.entries(measurements).map(([key, value]) => [
        key,
        value === '' ? null : Number.parseFloat(value),
      ])
    );
    const measurement = {
      ...(existingMeasurement || {}),
      id: id || `measurement_${Date.now()}`,
      date: date.toISOString(),
      image,
      ...numericMeasurements,
      createdAt: existingMeasurement?.createdAt || new Date().toISOString(),
    };

    try {
      if (id) await updateItem('measurements', measurement);
      else await addItem('measurements', measurement);
      await refreshData();
      toast.success(id ? 'Medição atualizada!' : 'Medição registrada!');
      navigate('/perfil');
    } catch (error) {
      console.error('Error saving measurement:', error);
      toast.error('Erro ao salvar medição');
    }
  };

  const removeMeasurement = async () => {
    if (!id || !existingMeasurement || !window.confirm('Excluir permanentemente esta medição? Esta ação não pode ser desfeita.')) return;
    try {
      await deleteItem('measurements', id);
      await refreshData();
      toast.success('Medição excluída');
      navigate('/perfil');
    } catch (error) {
      console.error('Error deleting measurement:', error);
      toast.error('Não foi possível excluir a medição');
    }
  };

  return (
    <div className="min-h-screen bg-[#090a0e] pb-10 text-white">
      <header className="sticky top-0 z-10 border-b border-white/[0.06] bg-[#090a0e]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 py-3">
          <Button onClick={() => navigate('/perfil')} variant="ghost" size="icon" aria-label="Voltar ao perfil" className="rounded-xl text-gray-300">
            <ArrowLeft size={21} />
          </Button>
          <h1 className="min-w-0 flex-1 truncate text-center font-bold tracking-tight">
            {id ? (isEditing ? 'Editar medição' : 'Medição') : 'Nova medição'}
          </h1>
          {id ? (
            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                onClick={isEditing ? saveMeasurement : () => setIsEditing(true)}
                variant={isEditing ? 'default' : 'ghost'}
                size={isEditing ? 'default' : 'icon'}
                aria-label={isEditing ? 'Salvar medição' : 'Editar medição'}
                title={isEditing ? 'Salvar' : 'Editar'}
                className={isEditing ? 'h-9 rounded-xl bg-blue-500 px-3 hover:bg-blue-400' : 'h-9 w-9 rounded-xl text-gray-300'}
                data-testid={isEditing ? 'save-measurement-button' : 'edit-measurement-button'}
              >
                {isEditing ? <span className="text-xs font-semibold">Salvar</span> : <Pencil size={17} />}
              </Button>
              {!isEditing && (
                <Button
                  type="button"
                  onClick={removeMeasurement}
                  variant="ghost"
                  size="icon"
                  aria-label="Excluir medição"
                  title="Excluir medição"
                  disabled={!existingMeasurement}
                  className="h-9 w-9 rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300"
                >
                  <Trash2 size={17} />
                </Button>
              )}
            </div>
          ) : (
            <Button onClick={saveMeasurement} className="h-9 rounded-xl bg-blue-500 px-4 hover:bg-blue-400" data-testid="save-measurement-button">
              Salvar
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-4 px-4 pt-5">
        <DateScrollPicker value={date} onChange={setDate} label="Data da medição" disabled={!isEditing} />

        <section className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#171a21] to-[#111319] p-4">
          <div className="mb-3 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
              <Camera size={18} />
            </span>
            <div>
              <h2 className="text-sm font-semibold">Foto de progresso</h2>
              <p className="mt-0.5 text-xs text-gray-500">Opcional · armazenada neste dispositivo</p>
            </div>
          </div>
          {image ? (
            <div className="relative overflow-hidden rounded-xl border border-white/10">
              <img src={image} alt="Progresso corporal" className="max-h-72 w-full object-cover" />
              {isEditing && <Button
                type="button"
                onClick={() => setImage(null)}
                variant="destructive"
                size="icon"
                aria-label="Remover foto"
                className="absolute right-2 top-2 h-9 w-9 rounded-xl bg-red-500/90"
              >
                <Trash2 size={16} />
              </Button>}
            </div>
          ) : isEditing ? (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/10 px-4 py-7 text-center transition hover:border-blue-500/30 hover:bg-blue-500/[0.03]">
              <ImagePlus size={25} className="mb-2 text-gray-500" />
              <span className="text-sm font-medium text-gray-300">Adicionar uma foto</span>
              <span className="mt-1 text-xs text-gray-600">JPG, PNG ou outra imagem até 10 MB</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" data-testid="image-upload-input" />
            </label>
          ) : null}
        </section>

        {MEASUREMENT_GROUPS.map(group => (
          <section key={group.title} className="rounded-2xl border border-white/[0.06] bg-[#14171d] p-4">
            <h2 className="mb-3 text-sm font-semibold">{group.title}</h2>
            <div className="grid grid-cols-2 gap-3">
              {group.fields.map(field => (
                <div key={field.key}>
                  <label htmlFor={`measurement-${field.key}`} className="mb-1.5 block text-xs text-gray-400">
                    {field.label} <span className="text-gray-600">({field.unit})</span>
                  </label>
                  <Input
                    id={`measurement-${field.key}`}
                    type="number"
                    min="0"
                    step={field.step || '0.1'}
                    value={measurements[field.key]}
                    onChange={event => updateMeasurement(field.key, event.target.value)}
                    readOnly={!isEditing}
                    className="h-11 rounded-xl border-white/[0.07] bg-[#0d0f13] text-sm focus-visible:ring-blue-500"
                  />
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
};

export default NewMeasurement;
