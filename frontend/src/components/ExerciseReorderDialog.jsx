import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';

const ExerciseReorderDialog = ({ open, onOpenChange, exercises, onSave }) => {
  const [ordered, setOrdered] = useState([]);
  const [preview, setPreview] = useState(null);
  const list = useRef(null);
  const drag = useRef(null);
  const frame = useRef(0);
  const stopDrag = useRef(null);

  useEffect(() => {
    if (open) setOrdered(exercises);
    return () => cancelAnimationFrame(frame.current);
  }, [open, exercises]);

  useEffect(() => {
    if (!open) { stopDrag.current?.(); drag.current = null; setPreview(null); }
    return () => stopDrag.current?.();
  }, [open]);

  const moveBy = (index, offset) => {
    setOrdered(current => {
      const target = index + offset;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const updatePosition = () => {
    const state = drag.current;
    const container = list.current;
    if (!state || !container) return;
    const bounds = container.getBoundingClientRect();
    const edge = 48;
    const speed = state.y < bounds.top + edge
      ? -Math.min(14, (bounds.top + edge - state.y) / 3)
      : state.y > bounds.bottom - edge ? Math.min(14, (state.y - bounds.bottom + edge) / 3) : 0;
    if (speed) container.scrollTop += speed;
    const rows = [...container.querySelectorAll('[data-reorder-id]')];
    const others = rows.filter(row => row.dataset.reorderId !== state.id);
    const center = state.y - state.offset + state.height / 2;
    const target = others.findIndex(row => {
      const rect = row.getBoundingClientRect();
      return center < rect.top + rect.height / 2;
    });
    const insertAt = target < 0 ? others.length : target;
    const sourceId = state.id;
    setOrdered(current => {
      const from = current.findIndex(item => String(item.id) === sourceId);
      if (from < 0 || from === insertAt) return current;
      const next = [...current];
      next.splice(insertAt, 0, next.splice(from, 1)[0]);
      return next;
    });
    frame.current = requestAnimationFrame(updatePosition);
  };

  const startDrag = (event, exercise) => {
    if (event.button !== 0 || drag.current) return;
    event.preventDefault();
    const row = event.currentTarget.closest('[data-reorder-id]');
    if (!row) return;
    const rect = row.getBoundingClientRect();
    const pointerId = event.pointerId;
    document.documentElement.setPointerCapture(pointerId);
    drag.current = { id: String(exercise.id), y: event.clientY, offset: event.clientY - rect.top, height: rect.height };
    setPreview({ name: exercise.name, top: rect.top, left: rect.left, width: rect.width });
    frame.current = requestAnimationFrame(updatePosition);
    const move = pointer => {
      if (pointer.pointerId !== pointerId || !drag.current) return;
      drag.current.y = pointer.clientY;
      setPreview({ name: exercise.name, top: pointer.clientY - drag.current.offset, left: rect.left, width: rect.width });
    };
    const finish = pointer => {
      if (pointer && pointer.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (document.documentElement.hasPointerCapture(pointerId)) document.documentElement.releasePointerCapture(pointerId);
      cancelAnimationFrame(frame.current);
      drag.current = null;
      stopDrag.current = null;
      setPreview(null);
    };
    stopDrag.current = finish;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-md flex-col gap-0 overflow-hidden border-white/10 bg-[#151820] p-0 text-white">
        <DialogHeader className="shrink-0 border-b border-white/[0.07] px-5 py-4 text-left">
          <DialogTitle>Reordenar exercícios</DialogTitle>
          <DialogDescription>Segure a alça e arraste até a posição desejada.</DialogDescription>
        </DialogHeader>
        <div ref={list} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-4">
          {ordered.map((exercise, index) => (
            <div key={exercise.id} data-reorder-id={String(exercise.id)}
              className={`flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#0e1015] p-2 transition-opacity ${preview && drag.current?.id === String(exercise.id) ? 'opacity-30' : ''}`}>
              <button type="button" aria-label={`Arrastar ${exercise.name}`}
                className="touch-none cursor-grab p-2 text-gray-400 active:cursor-grabbing"
                onPointerDown={event => startDrag(event, exercise)}>
                <GripVertical size={18} />
              </button>
              <span className="w-6 shrink-0 text-xs font-semibold tabular-nums text-blue-300">{String(index + 1).padStart(2, '0')}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{exercise.name}</span>
              <div className="flex shrink-0">
                <Button type="button" variant="ghost" size="icon" disabled={index === 0}
                  aria-label={`Mover ${exercise.name} para cima`} onClick={() => moveBy(index, -1)} className="h-8 w-8">
                  <ArrowUp size={16} />
                </Button>
                <Button type="button" variant="ghost" size="icon" disabled={index === ordered.length - 1}
                  aria-label={`Mover ${exercise.name} para baixo`} onClick={() => moveBy(index, 1)} className="h-8 w-8">
                  <ArrowDown size={16} />
                </Button>
              </div>
            </div>
          ))}
        </div>
        {preview && createPortal(<div aria-hidden="true" className="pointer-events-none fixed z-[100] flex items-center gap-3 rounded-xl border border-blue-400 bg-[#202c40] px-4 py-4 text-sm font-semibold text-white shadow-xl"
          style={{ top: preview.top, left: preview.left, width: preview.width }}>
          <GripVertical size={18} className="text-blue-300" /> {preview.name}
        </div>, document.body)}
        <div className="flex shrink-0 gap-2 border-t border-white/[0.07] p-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="h-10 flex-1 rounded-xl">Cancelar</Button>
          <Button type="button" onClick={() => { onSave(ordered); onOpenChange(false); }} className="h-10 flex-1 rounded-xl bg-blue-500">Salvar ordem</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExerciseReorderDialog;
