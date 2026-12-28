import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { useNavigate } from 'react-router-dom';
import { Play, Plus, Folder, FolderPlus, ChevronRight, Edit2, Trash2, Dumbbell } from 'lucide-react';
import BottomNav from '../components/BottomNav';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { addItem, deleteItem, updateItem } from '../utils/db';
import { toast } from 'sonner';

const Treino = () => {
  const { routines, folders, refreshData, setRoutineDraft, activeWorkout } = useApp();
  const navigate = useNavigate();
  const [selectedFolder, setSelectedFolder] = useState('all');
  const [showFolderDialog, setShowFolderDialog] = useState(false);
  const [editingFolder, setEditingFolder] = useState(null);
  const [folderName, setFolderName] = useState('');

  const filteredRoutines = selectedFolder === 'all'
    ? routines
    : routines.filter(r => r.folderId === selectedFolder);

  const startWorkout = (routine) => {
    if (activeWorkout) {
      toast.info('Já existe um treino em andamento. Retome-o ou cancele-o antes de iniciar outro.');
      navigate('/treino/ativo', { state: { resume: true } });
      return;
    }

    navigate('/treino/ativo', { state: routine ? { routine } : { type: 'quick' } });
  };

  const startQuickWorkout = () => {
    startWorkout(null);
  };

  const openNewFolder = () => {
    setEditingFolder(null);
    setFolderName('');
    setShowFolderDialog(true);
  };

  const openEditFolder = (folder) => {
    setEditingFolder(folder);
    setFolderName(folder.name);
    setShowFolderDialog(true);
  };

  const saveFolder = async () => {
    if (!folderName.trim()) {
      toast.error('Digite um nome para a pasta');
      return;
    }

    try {
      if (editingFolder) {
        await updateItem('folders', {
          ...editingFolder,
          name: folderName.trim(),
        });
        toast.success('Pasta atualizada!');
      } else {
        await addItem('folders', {
          id: `folder_${Date.now()}`,
          name: folderName.trim(),
          createdAt: new Date().toISOString(),
        });
        toast.success('Pasta criada!');
      }
      await refreshData();
      setShowFolderDialog(false);
    } catch (error) {
      console.error('Error saving folder:', error);
      toast.error('Erro ao salvar pasta');
    }
  };

  const deleteFolder = async (folderId) => {
    if (window.confirm('Tem certeza que deseja excluir esta pasta? As rotinas não serão excluídas.')) {
      try {
        await deleteItem('folders', folderId);
        await refreshData();
        if (selectedFolder === folderId) {
          setSelectedFolder('all');
        }
        toast.success('Pasta excluída!');
      } catch (error) {
        console.error('Error deleting folder:', error);
        toast.error('Erro ao excluir pasta');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-white pb-20">
      <div className="max-w-md mx-auto px-4 pt-7">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-1 flex items-center justify-between gap-2">
            <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Treino</h1>
            <span aria-hidden="true" className="whitespace-pre rounded-full border border-blue-400/15 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-200">
              {'ᕙ(  •̀ ᗜ •́  )ᕗ'}
            </span>
          </div>
          <p className="text-sm text-gray-500">Seu próximo progresso começa hoje</p>
        </div>

        {/* Quick Start */}
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-blue-500/15 bg-gradient-to-r from-[#172236] to-[#151821] p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300">
            <Dumbbell size={17} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold">Início rápido</h2>
            <p className="mt-0.5 text-[11px] text-gray-400">Treino vazio</p>
          </div>
          <div>
            <Button
              onClick={startQuickWorkout}
              data-testid="quick-start-button"
              aria-label="Iniciar treino rápido"
              className="h-9 w-9 rounded-xl bg-blue-500 p-0 text-white hover:bg-blue-400"
            >
              <Play size={16} fill="currentColor" />
            </Button>
          </div>
        </div>

        {/* Routines */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Rotinas</h2>
            <Button
              onClick={openNewFolder}
              data-testid="create-folder-button"
              size="icon"
              variant="ghost"
              aria-label="Criar pasta"
              title="Criar pasta"
              className="h-9 w-9 rounded-xl text-gray-400 hover:bg-white/[0.06] hover:text-white"
            >
              <FolderPlus size={19} />
            </Button>
          </div>

          <Button
            onClick={() => {
              setRoutineDraft(null);
              navigate('/rotina/nova');
            }}
            data-testid="new-routine-button"
            className="mb-3 h-11 w-full justify-center rounded-xl bg-blue-500/10 font-semibold text-blue-300 hover:bg-blue-500/15"
          >
            <Plus size={17} />
            Nova rotina
          </Button>

          {folders.length > 0 && <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedFolder('all')}
              className={`rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                selectedFolder === 'all'
                  ? 'bg-blue-500 text-white'
                  : 'border border-white/[0.07] bg-[#151820] text-gray-400'
              }`}
            >
              Todas
            </button>
            {folders.map((folder) => (
              <div key={folder.id} className="flex items-center gap-1">
                <button
                  onClick={() => setSelectedFolder(folder.id)}
                  className={`rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    selectedFolder === folder.id
                      ? 'bg-blue-500 text-white'
                      : 'border border-white/[0.07] bg-[#151820] text-gray-400'
                  }`}
                >
                  {folder.name}
                </button>
                {selectedFolder === folder.id && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEditFolder(folder)}
                      className="p-1 text-gray-400 hover:text-white"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => deleteFolder(folder.id)}
                      className="p-1 text-red-400 hover:text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>}

          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-300">Minhas rotinas</h3>
            <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-xs font-semibold tabular-nums text-gray-400">
              {filteredRoutines.length}
            </span>
          </div>

          {filteredRoutines.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#13161c] px-5 py-8 text-center">
              <Folder size={32} className="mx-auto mb-3 text-gray-600" />
              <p className="text-sm text-gray-400">Nenhuma rotina nesta lista</p>
              <p className="mt-1 text-xs text-gray-600">Crie uma rotina ou escolha outra pasta</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRoutines.map((routine) => (
                <div
                  key={routine.id}
                  className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#171a21] to-[#121419] p-4"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h3 className="mb-1 font-semibold">{routine.name}</h3>
                      {routine.exercises && routine.exercises.length > 0 && (
                        <>
                          <p className="mb-2 text-xs text-gray-400">
                            {routine.exercises.slice(0, 3).map(ex => ex.name).join(', ')}
                            {routine.exercises.length > 3 && '...'}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {routine.exercises.length} exercícios
                          </p>
                        </>
                      )}
                    </div>
                    <button
                      onClick={() => navigate(`/rotina/${routine.id}`)}
                      aria-label={`Editar rotina ${routine.name}`}
                      className="rounded-lg p-1 text-gray-500 hover:bg-white/[0.06] hover:text-white"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => startWorkout(routine)}
                      data-testid={`start-routine-${routine.id}`}
                      className="h-10 flex-1 rounded-xl bg-blue-500 hover:bg-blue-400"
                    >
                      <Play size={16} className="mr-2" fill="currentColor" />
                      Iniciar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <BottomNav />

      {/* Folder Dialog */}
      <Dialog open={showFolderDialog} onOpenChange={setShowFolderDialog}>
        <DialogContent className="bg-[#1a1a1b] border-gray-800">
          <DialogHeader>
            <DialogTitle>{editingFolder ? 'Editar Pasta' : 'Nova Pasta'}</DialogTitle>
            <DialogDescription>Organize suas rotinas em pastas com um nome fácil de reconhecer.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <label className="block text-sm font-medium mb-2">Nome da Pasta</label>
              <Input
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="Ex: Push, Pull, Legs"
                className="bg-[#111] border-gray-700"
                data-testid="folder-name-input"
                onKeyPress={(e) => e.key === 'Enter' && saveFolder()}
              />
            </div>
            <div className="flex gap-2 pt-4">
              <Button
                onClick={() => setShowFolderDialog(false)}
                variant="outline"
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={saveFolder}
                className="flex-1 bg-blue-500 hover:bg-blue-600"
                data-testid="save-folder-button"
              >
                Salvar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Treino;
