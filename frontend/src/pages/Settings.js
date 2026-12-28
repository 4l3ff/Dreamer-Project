import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Upload, Trash2, ExternalLink, Dumbbell, ChevronRight, CalendarDays, Timer, Bell, Volume2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { exportAllData, importAllData, clearSelectedData, updateItem } from '../utils/db';
import { DEFAULT_USER_PREFERENCES, useApp } from '../contexts/AppContext';
import { toast } from 'sonner';

import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Switch } from '../components/ui/switch';
import RestDurationPicker from '../components/RestDurationPicker';
import { Capacitor, registerPlugin } from '@capacitor/core';
import appVersion from '../appVersion.json';
import { LocalNotifications } from '@capacitor/local-notifications';
import { ensureRestNotificationChannel, REST_NOTIFICATION_ID, RestSounds } from '../utils/restNotifications';

const BackupDocuments = registerPlugin('BackupDocuments');
const CLEAR_OPTIONS = [
  { key: 'workouts', label: 'Treinos registrados e treino em andamento' },
  { key: 'routines', label: 'Rotinas e pastas' },
  { key: 'measurements', label: 'Medições corporais' },
  { key: 'customExercises', label: 'Exercícios criados manualmente' },
  { key: 'profile', label: 'Perfil e preferências' },
  { key: 'catalogExercises', label: 'Exercícios padrão do catálogo' },
];
const defaultSelection = () => Object.fromEntries(CLEAR_OPTIONS.map(({ key }) => [key, key !== 'catalogExercises']));

const Settings = () => {
  const [showAbout, setShowAbout] = useState(false);
  const [showClear, setShowClear] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [selection, setSelection] = useState(defaultSelection);
  const [clearing, setClearing] = useState(false);
  const navigate = useNavigate();
  const { refreshData, userProfile, setUserProfile, activeWorkout, setActiveWorkout } = useApp();
  const [preferences, setPreferences] = useState(DEFAULT_USER_PREFERENCES);

  useEffect(() => {
    setPreferences({
      ...DEFAULT_USER_PREFERENCES,
      ...(userProfile?.preferences || {}),
    });
  }, [userProfile]);

  const savePreferences = async (changes) => {
    const updatedPreferences = { ...preferences, ...changes };
    const updatedProfile = {
      ...userProfile,
      id: userProfile?.id || 'main',
      preferences: updatedPreferences,
    };
    try {
      await updateItem('userProfile', updatedProfile);
      setPreferences(updatedPreferences);
      setUserProfile(updatedProfile);
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast.error('Não foi possível salvar essa preferência');
    }
  };

  const setNotificationsEnabled = async (enabled) => {
    const isNative = Capacitor.isNativePlatform();
    if (enabled && !isNative && typeof Notification === 'undefined') {
      toast.error('Notificações não são compatíveis com este navegador');
      return;
    }
    try {
      let exactAlarmGranted = true;
      if (enabled && isNative) {
        let { display } = await LocalNotifications.checkPermissions();
        if (display !== 'granted') {
          ({ display } = await LocalNotifications.requestPermissions());
        }
        if (display !== 'granted') {
          toast.error('Permita notificações nas configurações do dispositivo para ativar esse recurso');
          return;
        }
        if (Capacitor.getPlatform() === 'android') {
          try {
            let { exact_alarm: exactAlarm } = await LocalNotifications.checkExactNotificationSetting();
            if (exactAlarm !== 'granted') {
              ({ exact_alarm: exactAlarm } = await LocalNotifications.changeExactNotificationSetting());
            }
            exactAlarmGranted = exactAlarm === 'granted';
          } catch (error) {
            exactAlarmGranted = false;
            console.error('Could not configure Android exact alarms:', error);
          }
          await ensureRestNotificationChannel(preferences.notificationsSoundEnabled !== false, preferences);
        }
      } else if (enabled && Notification.permission !== 'granted') {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          toast.error('Permita notificações no navegador para ativar esse recurso');
          return;
        }
      }
      await savePreferences({ notificationsEnabled: enabled });
      if (enabled && Capacitor.getPlatform() === 'android' && !exactAlarmGranted) {
        toast.warning('As notificações serão ativadas, mas sem “Alarmes e lembretes” o Android pode atrasar os avisos.');
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      toast.error('Não foi possível ativar as notificações');
    }
  };

  const setNotificationsSoundEnabled = async (enabled) => {
    try {
      if (
        preferences.notificationsEnabled
        && Capacitor.getPlatform() === 'android'
      ) {
        await ensureRestNotificationChannel(enabled, preferences);
      }
      await savePreferences({ notificationsSoundEnabled: enabled });
    } catch (error) {
      console.error('Error configuring notification sound:', error);
      toast.error('Não foi possível alterar o som das notificações');
    }
  };

  const chooseRestSound = async () => {
    try {
      const result = await RestSounds.pickSound({ uri: preferences.restSoundUri || '' });
      if (result.cancelled) return;
      await savePreferences({
        restSoundUri: result.uri,
        restSoundName: result.name,
        restSoundChannelId: result.channelId,
        notificationsSoundEnabled: true,
      });
      toast.success('Som do descanso atualizado');
    } catch (error) {
      console.error('Não foi possível selecionar o som:', error);
      toast.error('Não foi possível selecionar o som');
    }
  };

  const resetRestSound = async () => {
    try {
      await ensureRestNotificationChannel(true);
      await savePreferences({
        restSoundUri: null,
        restSoundName: null,
        restSoundChannelId: null,
        notificationsSoundEnabled: true,
      });
      toast.success('Som do canal padrão selecionado');
    } catch (error) {
      toast.error('Não foi possível alterar o som');
    }
  };

  const handleExport = async () => {
    try {
      const data = await exportAllData();
      const content = JSON.stringify({ ...data, activeWorkout }, null, 2);
      const filename = `dreamer_backup_${new Date().toISOString().split('T')[0]}.json`;
      if (Capacitor.getPlatform() === 'android') {
        const result = await BackupDocuments.exportBackup({ content, filename });
        if (!result.cancelled) toast.success('Backup salvo com sucesso!');
        return;
      }
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Backup exportado com sucesso!');
    } catch (error) {
      console.error('Error exporting data:', error);
      toast.error('Erro ao exportar dados');
    }
  };

  const restoreBackup = async (content) => {
    const data = JSON.parse(content);
    await importAllData(data);
    if (data.activeWorkout && typeof data.activeWorkout.id === 'string'
      && typeof data.activeWorkout.startTime === 'string' && Array.isArray(data.activeWorkout.exercises)) {
      setActiveWorkout(data.activeWorkout);
    }
    await refreshData();
    toast.success('Backup importado com sucesso!');
  };

  const handleImport = async () => {
    if (Capacitor.getPlatform() === 'android') {
      try {
        const result = await BackupDocuments.importBackup();
        if (!result.cancelled) await restoreBackup(result.content);
      } catch (error) {
        console.error('Error importing data:', error);
        toast.error('Erro ao importar dados');
      }
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (file) {
        try {
          await restoreBackup(await file.text());
        } catch (error) {
          console.error('Error importing data:', error);
          toast.error('Erro ao importar dados');
        }
      }
    };
    input.click();
  };

  const handleClearData = async () => {
    if (clearing || !Object.values(selection).some(Boolean)) return;
    setClearing(true);
    try {
      await clearSelectedData(selection);
      if (selection.workouts) {
        setActiveWorkout(null);
        if (Capacitor.isNativePlatform()) {
          try {
            await LocalNotifications.cancel({ notifications: [{ id: REST_NOTIFICATION_ID }] });
          } catch (error) {
            console.error('Não foi possível cancelar o aviso de descanso:', error);
            toast.warning('Não foi possível cancelar o aviso de descanso');
          }
        }
      }
      await refreshData();
      setConfirmClear(false);
      setShowClear(false);
      toast.success('Dados selecionados removidos');
    } catch (error) {
      console.error('Error clearing data:', error);
      toast.error('Erro ao limpar dados');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-white pb-6">
      {/* Header */}
      <div className="sticky top-0 bg-[#0a0a0b] border-b border-gray-800 z-10">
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
            <h1 className="text-xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Configurações
            </h1>
            <div className="w-10" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-md mx-auto px-4 pt-6">
        <p className="text-gray-400 mb-6">Gerencie seus dados</p>

        <button
          type="button"
          onClick={() => navigate('/exercicios', { state: { manageLibrary: true } })}
          className="mb-8 flex w-full items-center gap-3 rounded-2xl border border-white/[0.07] bg-gradient-to-r from-[#171b25] to-[#14171e] p-4 text-left transition hover:border-blue-500/30"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
            <Dumbbell size={21} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Biblioteca de exercícios</span>
            <span className="mt-0.5 block text-sm text-gray-500">Criar e editar seus exercícios</span>
          </span>
          <ChevronRight size={18} className="text-gray-500" />
        </button>

        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">Preferências do treino</h2>
          <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#171a21] to-[#121419]">
            <div className="flex items-center gap-3 border-b border-white/[0.06] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-300">
                <CalendarDays size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <label htmlFor="first-day-of-week" className="block text-sm font-semibold">Primeiro dia da semana</label>
                <p className="mt-0.5 text-xs text-gray-500">Usado para organizar os resumos semanais</p>
              </div>
              <select
                id="first-day-of-week"
                value={preferences.firstDayOfWeek}
                onChange={event => savePreferences({ firstDayOfWeek: event.target.value })}
                className="h-10 max-w-[120px] rounded-xl border border-white/10 bg-[#0d0f13] px-3 text-sm text-white outline-none focus:border-blue-500"
              >
                <option value="monday">Segunda</option>
                <option value="sunday">Domingo</option>
              </select>
            </div>

            <div className="flex items-center gap-3 border-b border-white/[0.06] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300">
                <Timer size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Descanso automático</p>
                <p className="mt-0.5 text-xs text-gray-500">Aplicado a novos exercícios e rotinas</p>
              </div>
              <div className="w-28 shrink-0">
                <RestDurationPicker
                  id="default-rest-time"
                  value={preferences.defaultRestEnabled ? preferences.defaultRestTime : 0}
                  onChange={value => savePreferences({
                    defaultRestTime: value,
                    defaultRestEnabled: value > 0,
                  })}
                  ariaLabel="Tempo de descanso automático"
                  className="h-10"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
                <Bell size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Notificações de descanso</p>
                <p className="mt-0.5 text-xs text-gray-500">Aviso quando o timer terminar</p>
              </div>
              <Switch
                checked={preferences.notificationsEnabled}
                onCheckedChange={setNotificationsEnabled}
                aria-label="Ativar notificações de descanso"
              />
            </div>
            {preferences.notificationsEnabled && <div className="flex items-center gap-3 border-t border-white/[0.06] px-4 py-3 pl-[68px]">
              <Volume2 size={17} className="shrink-0 text-gray-500" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-300">Som da notificação</p>
                <p className="mt-0.5 text-xs text-gray-500">Som do aviso, respeitando o volume e o modo silencioso</p>
              </div>
              <Switch
                checked={preferences.notificationsSoundEnabled !== false}
                onCheckedChange={setNotificationsSoundEnabled}
                disabled={!preferences.notificationsEnabled}
                aria-label="Ativar som das notificações de descanso"
              />
            </div>}
            {preferences.notificationsEnabled && Capacitor.getPlatform() === 'android' && (
              <div className="space-y-2 border-t border-white/[0.06] px-4 py-3 pl-[68px]">
                <p className="truncate text-xs text-gray-400">
                  Som atual · {preferences.restSoundName || 'Canal padrão do Dreamer'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={chooseRestSound}
                    disabled={preferences.notificationsSoundEnabled === false}>
                    Escolher som
                  </Button>
                  {preferences.restSoundUri && (
                    <Button type="button" variant="ghost" size="sm" onClick={resetRestSound}
                      disabled={preferences.notificationsSoundEnabled === false}>
                      Usar padrão
                    </Button>
                  )}
                </div>
              </div>
            )}
            {Capacitor.getPlatform() === 'android' && (
              <p className="border-t border-white/[0.06] px-4 py-3 text-[11px] leading-relaxed text-gray-500">
                Permita notificações para recebê-las na tela bloqueada. “Alarmes e lembretes” melhora a pontualidade do aviso.
              </p>
            )}
          </div>
        </section>

        {/* Backup & Restore */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">Backup & Restauração</h2>
          <div className="space-y-3">
            <div className="bg-[#1a1a1b] rounded-2xl p-5 border border-gray-800">
              <div className="flex items-start gap-3 mb-3">
                <Download size={24} className="text-blue-500 mt-1" />
                <div className="flex-1">
                  <h3 className="font-semibold mb-1">Exportar Backup</h3>
                  <p className="text-sm text-gray-400">
                    Salve todos os seus dados em um arquivo JSON
                  </p>
                </div>
              </div>
              <Button
                onClick={handleExport}
                className="w-full bg-blue-500 hover:bg-blue-600"
                data-testid="export-button"
              >
                <Download size={16} className="mr-2" />
                Exportar Dados
              </Button>
            </div>

            <div className="bg-[#1a1a1b] rounded-2xl p-5 border border-gray-800">
              <div className="flex items-start gap-3 mb-3">
                <Upload size={24} className="text-green-500 mt-1" />
                <div className="flex-1">
                  <h3 className="font-semibold mb-1">Importar Backup</h3>
                  <p className="text-sm text-gray-400">
                    Restaure seus dados de um arquivo de backup
                  </p>
                </div>
              </div>
              <Button
                onClick={handleImport}
                variant="outline"
                className="w-full"
                data-testid="import-button"
              >
                <Upload size={16} className="mr-2" />
                Importar Dados
              </Button>
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">Gerenciamento de Dados</h2>
          <div className="bg-[#1a1a1b] rounded-2xl p-5 border border-red-900/30">
            <div className="flex items-start gap-3 mb-3">
              <Trash2 size={24} className="text-red-500 mt-1" />
              <div className="flex-1">
                <h3 className="font-semibold mb-1 text-red-500">Limpar dados selecionados</h3>
                <p className="text-sm text-gray-400">
                  Escolha quais dados deseja remover permanentemente
                </p>
              </div>
            </div>
            <Button
              onClick={() => { setSelection(defaultSelection()); setShowClear(true); }}
              variant="destructive"
              className="w-full bg-red-500 hover:bg-red-600"
              data-testid="clear-data-button"
            >
              <Trash2 size={16} className="mr-2" />
              Limpar Dados
            </Button>
          </div>
        </div>

        {/* About */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Sobre</h2>

          <div
            onClick={() => setShowAbout(true)}
            className="bg-[#1a1a1b] rounded-2xl p-5 border border-gray-800 cursor-pointer hover:border-blue-500/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Info size={22} className="text-blue-500" />
              <div className="flex-1">
                <h3 className="font-semibold">Sobre o App</h3>
                <p className="text-sm text-gray-400">Versão e informações</p>
              </div>
            </div>
          </div>
        </div>

        <Dialog open={showClear} onOpenChange={open => { if (!clearing) setShowClear(open); }}>
          <DialogContent className="max-h-[90vh] overflow-y-auto bg-[#1a1a1b] border-gray-800 text-white">
            <DialogHeader>
              <DialogTitle>Limpar dados</DialogTitle>
              <DialogDescription>Selecione os dados que deseja excluir. Esta ação é permanente.</DialogDescription>
            </DialogHeader>
            <label className="flex items-center gap-3 border-b border-white/10 pb-3 font-semibold">
              <input type="checkbox" className="accent-red-500" checked={Object.values(selection).every(Boolean)}
                onChange={event => setSelection(Object.fromEntries(CLEAR_OPTIONS.map(({ key }) => [key, event.target.checked])))} />
              Selecionar tudo
            </label>
            <div className="space-y-3">
              {CLEAR_OPTIONS.map(({ key, label }) => (
                <label key={key} className="flex items-center gap-3 text-sm">
                  <input type="checkbox" className="accent-red-500" checked={selection[key]}
                    onChange={event => setSelection(current => ({ ...current, [key]: event.target.checked }))} />
                  {label}
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" disabled={clearing} onClick={() => setShowClear(false)}>Cancelar</Button>
              <Button variant="destructive" className="flex-1" disabled={clearing || !Object.values(selection).some(Boolean)}
                onClick={() => setConfirmClear(true)}>Excluir selecionados</Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={confirmClear} onOpenChange={open => { if (!clearing) setConfirmClear(open); }}>
          <DialogContent className="max-w-sm rounded-2xl border-red-500/20 bg-[#1a1a1b] text-white">
            <DialogHeader>
              <DialogTitle>Confirmar exclusão?</DialogTitle>
              <DialogDescription className="text-gray-400">
                Todos os dados selecionados serão excluídos permanentemente. Não será possível desfazer esta ação.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" disabled={clearing} onClick={() => setConfirmClear(false)}>Cancelar</Button>
              <Button variant="destructive" className="flex-1" disabled={clearing} onClick={handleClearData}>
                {clearing ? 'Excluindo...' : 'Excluir permanentemente'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* About Dialog */}
        <Dialog open={showAbout} onOpenChange={setShowAbout}>
          <DialogContent className="max-h-[90vh] overflow-y-auto bg-[#1a1a1b] border-gray-800 text-white">
            <DialogHeader>
              <DialogTitle>Sobre o App</DialogTitle>
              <DialogDescription>Informações sobre o Dreamer e suas funcionalidades.</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <div className="text-center py-6">
                  <img src="/dreamerlogo.png" alt="Logo do Dreamer"
                    className="mx-auto mb-4 h-20 w-20 rounded-2xl object-contain" />

                <h2 className="text-2xl font-bold mb-2">Dreamer</h2>
                <p className="text-gray-400">Versão {appVersion.version}</p>
              </div>

              <div className="bg-[#0a0a0b] rounded-xl p-4 space-y-2 text-sm">
                <p className="text-gray-300">
                  O Dreamer organiza seus treinos, exercícios e evolução física com armazenamento local e funcionamento offline.
                </p>

                <p className="text-gray-400">Recursos:</p>

                <ul className="text-gray-400 space-y-1 ml-4 list-disc">
                  <li>Criação de rotinas personalizadas</li>
                  <li>Biblioteca de exercícios com instruções e mídia própria</li>
                  <li>Registro de séries, supersets e descanso ajustável</li>
                  <li>Treino ativo que continua ao navegar pelo app</li>
                  <li>Histórico e estatísticas</li>
                  <li>Medições corporais completas</li>
                  <li>Backup, restauração e funcionamento offline</li>
                </ul>
              </div>

              <div className="bg-[#0a0a0b] rounded-xl p-4 text-center">
                <p className="text-gray-400 text-sm mb-2">Desenvolvido por</p>

                <a
                  href="https://technoserp.pages.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 text-blue-500 font-semibold text-lg hover:text-blue-400 transition-colors"
                >
                  TechnoSerp <ExternalLink size={16} className="opacity-80" />
                </a>
                <p className="mt-2 text-xs text-gray-500">© 2026 TechnoSerp · Aleff Pontes</p>

              </div>

              <Button
                onClick={() => setShowAbout(false)}
                className="w-full bg-blue-500 hover:bg-blue-600"
              >
                Fechar
              </Button>
            </div>
          </DialogContent>
        </Dialog>

      </div>
    </div>
  );
};

export default Settings;
