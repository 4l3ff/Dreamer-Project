import { useEffect, useRef, useState } from 'react';

export const useExerciseDrag = setExercises => {
  const cleanup = useRef(null);
  const [draggedId, setDraggedId] = useState(null);
  useEffect(() => () => cleanup.current?.(), []);

  const handle = id => ({
    onPointerDown: event => {
      if (event.button !== 0) return;
      event.preventDefault();
      cleanup.current?.();
      const sourceId = String(id);
      const pointerId = event.pointerId;
      document.documentElement.setPointerCapture(pointerId);
      const move = pointer => {
        if (pointer.pointerId !== pointerId) return;
        const row = document.elementFromPoint(pointer.clientX, pointer.clientY)?.closest('[data-exercise-row]');
        const targetId = row?.getAttribute('data-exercise-row');
        if (targetId && targetId !== sourceId) {
          setExercises(current => {
            const from = current.findIndex(item => String(item.id) === sourceId);
            const to = current.findIndex(item => String(item.id) === targetId);
            if (from < 0 || to < 0 || from === to) return current;
            const next = [...current];
            next.splice(to, 0, next.splice(from, 1)[0]);
            return next;
          });
        }
        if (pointer.clientY < 90) window.scrollBy(0, -12);
        if (pointer.clientY > window.innerHeight - 90) window.scrollBy(0, 12);
      };
      const finish = pointer => {
        if (pointer && pointer.pointerId !== pointerId) return;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        if (document.documentElement.hasPointerCapture(pointerId)) {
          document.documentElement.releasePointerCapture(pointerId);
        }
        cleanup.current = null;
        setDraggedId(null);
      };
      cleanup.current = finish;
      setDraggedId(sourceId);
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
    },
  });
  return { handle, draggedId };
};
