import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { ArrowLeft, Camera } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import DateScrollPicker from '../components/DateScrollPicker';
import { updateItem } from '../utils/db';
import { toast } from 'sonner';

const EditProfile = () => {
  const navigate = useNavigate();
  const { userProfile, refreshData } = useApp();

  const [name, setName] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [sex, setSex] = useState('');
  const [birthDate, setBirthDate] = useState(null);
  const [photo, setPhoto] = useState(null);

  useEffect(() => {
    if (userProfile) {
      setName(userProfile.name || '');
      setWeight(userProfile.weight?.toString() || '');
      setHeight(userProfile.height?.toString() || '');
      setSex(userProfile.sex || '');
      setBirthDate(userProfile.birthDate ? new Date(userProfile.birthDate) : null);
      setPhoto(userProfile.photo || null);
    }
  }, [userProfile]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Escolha uma foto de até 10 MB');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setPhoto(reader.result);
    reader.onerror = () => toast.error('Não foi possível ler essa foto');
    reader.readAsDataURL(file);
  };

  const saveProfile = async () => {
    if (!name.trim()) {
      toast.error('Digite seu nome');
      return;
    }

    const updatedProfile = {
      ...userProfile,
      id: 'main',
      name: name.trim(),
      weight: parseFloat(weight) || 70,
      height: parseFloat(height) || 170,
      sex,
      birthDate: birthDate ? birthDate.toISOString() : null,
      photo,
    };

    try {
      await updateItem('userProfile', updatedProfile);
      await refreshData();
      toast.success('Perfil atualizado!');
      navigate('/perfil');
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error('Erro ao salvar perfil');
    }
  };

  return (
    <div className="min-h-screen bg-[#090a0e] text-white pb-10">
      {/* Header */}
      <div className="sticky top-0 bg-[#090a0e]/95 backdrop-blur-xl border-b border-white/[0.06] z-10">
        <div className="max-w-md mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              onClick={() => navigate('/perfil')}
              variant="ghost"
              size="icon"
              data-testid="back-button"
            >
              <ArrowLeft size={24} />
            </Button>
            <h1 className="text-lg font-bold tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Editar Perfil
            </h1>
            <Button
              onClick={saveProfile}
              className="h-9 rounded-xl bg-blue-500 px-4 hover:bg-blue-400"
              data-testid="save-profile-button"
            >
              Salvar
            </Button>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-md mx-auto px-4 pt-5">
        {/* Profile Photo */}
        <section className="mb-6 rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#1a1e29] to-[#12151b] p-5">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {photo ? (
                <img
                  src={photo}
                  alt="Foto do perfil"
                  className="h-20 w-20 rounded-2xl border border-white/10 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-3xl font-bold">
                  {name.charAt(0) || 'U'}
                </div>
              )}
              <label className="absolute -bottom-2 -right-2 cursor-pointer rounded-xl border-2 border-[#171a21] bg-blue-500 p-2 text-white transition-colors hover:bg-blue-400">
                <Camera size={16} />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                  data-testid="photo-upload-input"
                />
              </label>
            </div>
            <div className="min-w-0">
              <p className="font-semibold">{name || 'Seu perfil'}</p>
              <p className="mt-1 text-xs leading-relaxed text-gray-500">Adicione uma foto e mantenha seus dados físicos atualizados.</p>
            </div>
          </div>
        </section>

        {/* Form Fields */}
        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-400">Nome</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome"
              className="h-12 rounded-xl border-white/[0.08] bg-[#14171d] focus-visible:ring-blue-500"
              data-testid="name-input"
            />
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-[#14171d] p-4">
            <h2 className="mb-3 text-sm font-semibold">Dados físicos</h2>
            <div className="mb-3">
              <label htmlFor="profile-sex" className="mb-2 block text-xs text-gray-400">Sexo</label>
              <select
                id="profile-sex"
                value={sex}
                onChange={event => setSex(event.target.value)}
                className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#0d0f13] px-3 text-sm text-white outline-none focus:border-blue-500"
              >
                <option value="">Selecione (opcional)</option>
                <option value="male">Masculino</option>
                <option value="female">Feminino</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-2 block text-xs text-gray-400">Peso (kg)</label>
              <Input
                type="number"
                min="1"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="70"
                className="h-11 rounded-xl border-white/[0.08] bg-[#0d0f13]"
                data-testid="weight-input"
              />
            </div>
            <div>
              <label className="mb-2 block text-xs text-gray-400">Altura (cm)</label>
              <Input
                type="number"
                min="1"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="170"
                className="h-11 rounded-xl border-white/[0.08] bg-[#0d0f13]"
                data-testid="height-input"
              />
            </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-[#14171d] p-4">
            {birthDate ? (
              <>
                <DateScrollPicker
                  value={birthDate}
                  onChange={setBirthDate}
                  label="Data de nascimento"
                />
                <Button type="button" variant="ghost" onClick={() => setBirthDate(null)} className="mt-2 h-8 px-2 text-xs text-gray-500 hover:text-white">
                  Remover data de nascimento
                </Button>
              </>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Data de nascimento</p>
                  <p className="mt-1 text-xs text-gray-500">Opcional · ainda não informada</p>
                </div>
                <Button type="button" variant="outline" onClick={() => setBirthDate(new Date())} className="h-9 shrink-0 rounded-xl border-white/10 bg-transparent text-xs">
                  Adicionar
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditProfile;