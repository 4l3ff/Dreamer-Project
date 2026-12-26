import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { ArrowLeft, Plus, Edit, Trash2, Folder, FolderPlus } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { addItem, updateItem, deleteItem } from '../utils/db';
import { toast } from 'sonner';

const FolderManagement = () => {
  const navigate = useNavigate();
  const { folders, routines, refreshData } = useApp();

  const [showDialog, setShowDialog] = useState(false);
  const [editingFolder, setEditingFolder] = useState(null);
  const [folderName, setFolderName] = useState('');

  const openNewFolder = () => {
    setEditingFolder(null);
    setFolderName('');
    setShowDialog(true);
  };

  const openEditFolder = (folder) => {
    setEditingFolder(folder);
    setFolderName(folder.name);
    setShowDialog(true);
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
      setShowDialog(false);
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
        toast.success('Pasta excluída!');
      } catch (error) {
        console.error('Error deleting folder:', error);
        toast.error('Erro ao excluir pasta');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#090a0e] pb-8 text-white">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b border-white/[0.06] bg-[#090a0e]/95 backdrop-blur-xl">
        <div className="max-w-md mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              onClick={() => navigate('/treino')}
              variant="ghost"
              size="icon"
              data-testid="back-button"
            >
              <ArrowLeft size={24} />
            </Button>
            <h1 className="text-lg font-bold tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Pastas de rotinas
            </h1>
            <Button
              onClick={openNewFolder}
              variant="ghost"
              size="icon"
              data-testid="new-folder-button"
            >
              <Plus size={24} />
            </Button>
          </div>
        </div>
      </div>

      {/* Folder List */}
      <div className="max-w-md mx-auto px-4 pt-5">
        {folders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 bg-[#13161c] px-6 py-9 text-center">
            <FolderPlus size={38} className="mx-auto mb-4 text-gray-600" />
            <p className="text-gray-300">Suas rotinas ainda não têm pastas</p>
            <p className="mb-4 mt-1 text-sm text-gray-500">Crie uma pasta para organizar seus treinos.</p>
            <Button
              onClick={openNewFolder}
              className="rounded-xl bg-blue-500 hover:bg-blue-400"
            >
              <Plus size={20} className="mr-2" />
              Criar Pasta
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {folders.map((folder) => (
              <div
                key={folder.id}
                className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-gradient-to-r from-[#171a21] to-[#121419] p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10">
                    <Folder size={19} className="text-blue-400" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold">{folder.name}</h3>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {routines.filter(routine => routine.folderId === folder.id).length} rotinas
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => openEditFolder(folder)}
                    variant="ghost"
                    size="icon"
                    data-testid={`edit-folder-${folder.id}`}
                  >
                    <Edit size={18} />
                  </Button>
                  <Button
                    onClick={() => deleteFolder(folder.id)}
                    variant="ghost"
                    size="icon"
                    className="rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300"
                    data-testid={`delete-folder-${folder.id}`}
                  >
                    <Trash2 size={18} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Folder Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="border-white/10 bg-[#151820] text-white">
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
                placeholder="Ex: Upper Body, Push, Pull"
                className="h-11 rounded-xl border-white/[0.07] bg-[#0d0f13]"
                data-testid="folder-name-input"
              />
            </div>
            <div className="flex gap-2 pt-4">
              <Button
                onClick={() => setShowDialog(false)}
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

export default FolderManagement;