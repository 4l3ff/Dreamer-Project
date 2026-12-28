import React, { useState } from 'react';
import { ArrowLeftRight, ListOrdered, MoreVertical, Unlink, Trash2 } from 'lucide-react';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

const ExerciseOptionsMenu = ({
  onReorder,
  onReplace,
  onRemoveFromSuperset,
  onRemove,
  hasSuperset,
}) => {
  const [open, setOpen] = useState(false);
  return (
  <DropdownMenu open={open} onOpenChange={setOpen}>
    <DropdownMenuTrigger asChild>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onPointerDown={event => event.preventDefault()}
        onClick={() => setOpen(current => !current)}
        aria-label="Mais opções do exercício"
        className="h-9 w-9 shrink-0 touch-pan-y rounded-xl text-gray-400 hover:bg-white/[0.07] hover:text-white"
      >
        <MoreVertical size={18} />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-56 border-white/10 bg-[#191c24] text-gray-200">
      <DropdownMenuItem onSelect={onReorder} className="cursor-pointer focus:bg-white/[0.07] focus:text-white">
        <ListOrdered size={16} />
        Reordenar exercícios
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={onReplace} className="cursor-pointer focus:bg-white/[0.07] focus:text-white">
        <ArrowLeftRight size={16} />
        Substituir exercício
      </DropdownMenuItem>
      {hasSuperset && (
        <DropdownMenuItem onSelect={onRemoveFromSuperset} className="cursor-pointer focus:bg-white/[0.07] focus:text-white">
          <Unlink size={16} />
          Remover do superset
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator className="bg-white/10" />
      <DropdownMenuItem onSelect={onRemove} className="cursor-pointer text-red-400 focus:bg-red-500/10 focus:text-red-300">
        <Trash2 size={16} />
        Remover exercício
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
  );
};

export default ExerciseOptionsMenu;
