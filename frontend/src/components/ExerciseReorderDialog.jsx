import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';

const ExerciseReorderDialog = ({ open, onOpenChange, exercises, onSave }) => {
  const [orderedExercises, setOrderedExercises] = useState([]);

  useEffect(() => {
    if (open) setOrderedExercises(exercises);
  }, [open, exercises]);

  const moveExercise = (index, offset) => {
    const nextIndex = index + offset;
    if (nextIndex < 0 || nextIndex >= orderedExercises.length) return;
    setOrderedExercises(current => {
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  const saveOrder = () => {
    onSave(orderedExercises);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden border-white/10 bg-[#151820] p-0 text-white sm:max-w-md">
        <DialogHeader className="border-b border-white/[0.07] px-5 py-4">
          <DialogTitle>Reordenar exercícios</DialogTitle>
          <DialogDescription>Use as setas para organizar a sequência do treino.</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
          {orderedExercises.map((exercise, index) => (
            <div key={exercise.id || `${exercise.name}-${index}`} className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#0e1015] p-2">
              <GripVertical size={16} className="ml-1 shrink-0 text-gray-600" />
              <span className="w-6 shrink-0 text-xs font-semibold tabular-nums text-blue-300">{String(index + 1).padStart(2, '0')}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{exercise.name}</span>
              <div className="flex shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={index === 0}
                  aria-label={`Mover ${exercise.name} para cima`}
                  onClick={() => moveExercise(index, -1)}
                  className="h-8 w-8 rounded-lg text-gray-400 hover:bg-white/[0.07] hover:text-white"
                >
                  <ArrowUp size={16} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={index === orderedExercises.length - 1}
                  aria-label={`Mover ${exercise.name} para baixo`}
                  onClick={() => moveExercise(index, 1)}
                  className="h-8 w-8 rounded-lg text-gray-400 hover:bg-white/[0.07] hover:text-white"
                >
                  <ArrowDown size={16} />
                </Button>
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-2 border-t border-white/[0.07] p-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="h-10 flex-1 rounded-xl border-white/10 bg-transparent">
            Cancelar
          </Button>
          <Button type="button" onClick={saveOrder} className="h-10 flex-1 rounded-xl bg-blue-500 hover:bg-blue-400">
            Salvar ordem
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExerciseReorderDialog;
