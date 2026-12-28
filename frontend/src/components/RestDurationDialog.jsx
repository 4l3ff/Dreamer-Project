import React from 'react';
import { Clock3 } from 'lucide-react';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';

const REST_PRESETS = [0, 30, 60, 90, 120, 180];

export const formatRestDuration = (seconds) => {
  if (!seconds) return 'Desativado';
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (minutes === 0) return `${remainder}s`;
  if (remainder === 0) return `${minutes}min`;
  return `${minutes}min ${remainder}s`;
};

const RestDurationDialog = ({
  open,
  onOpenChange,
  value,
  onChange,
  description,
  onSave,
  saveLabel = 'Aplicar descanso',
}) => {
  const selectedSeconds = Math.max(0, Math.min(300, Number(value) || 0));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm border-white/10 bg-[#151820] p-5 text-white">
        <DialogHeader>
          <DialogTitle>Descanso entre séries</DialogTitle>
          <DialogDescription>
            {description || 'Escolha o intervalo automático entre as séries.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 pt-2">
          <div className="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/10 to-violet-500/10 px-4 py-5 text-center">
            <Clock3 size={19} className="mx-auto mb-2 text-blue-300" />
            <p className="text-2xl font-bold tracking-tight text-white">{formatRestDuration(selectedSeconds)}</p>
            <p className="mt-1 text-xs text-gray-400">
              {selectedSeconds === 0 ? 'O descanso automático ficará desligado' : 'entre cada série concluída'}
            </p>
          </div>
          <div className="space-y-2">
            <input
              type="range"
              min="0"
              max="300"
              step="5"
              value={selectedSeconds}
              onChange={event => onChange(Number(event.target.value))}
              aria-label="Tempo de descanso entre séries"
              className="h-2 w-full cursor-pointer accent-blue-400"
            />
            <div className="flex justify-between text-[11px] text-gray-500">
              <span>Desativado</span>
              <span>5 min</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {REST_PRESETS.map(seconds => (
              <button
                key={seconds}
                type="button"
                onClick={() => onChange(seconds)}
                aria-pressed={selectedSeconds === seconds}
                className={`rounded-xl border px-2 py-2.5 text-xs font-medium transition ${
                  selectedSeconds === seconds
                    ? 'border-blue-400/35 bg-gradient-to-br from-blue-500/20 to-violet-500/10 text-blue-100 shadow-[0_0_14px_rgba(59,130,246,0.08)]'
                    : 'border-white/[0.08] bg-gradient-to-br from-white/[0.035] to-transparent text-gray-300 hover:border-blue-400/20 hover:bg-blue-500/[0.06]'
                }`}
              >
                {formatRestDuration(seconds)}
              </button>
            ))}
          </div>
          <Button
            type="button"
            onClick={onSave}
            className="h-11 w-full rounded-xl bg-blue-500 font-semibold text-white hover:bg-blue-400"
          >
            {saveLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RestDurationDialog;
